import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import * as admin from "firebase-admin";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbxMt85mSvEorEc3vkN57yB19EPfRqYwsx-6miIPHYZXVb6Nx_x_OQG52ppsZzAhENguPg/exec";
const ASAAS_API_KEY = process.env.ASAAS_API_KEY || "";
const ASAAS_SANDBOX_API_KEY = process.env.ASAAS_SANDBOX_API_KEY || "";

// Inicialização do Firebase Admin
let db: admin.firestore.Firestore | null = null;

function initializeFirebase() {
  if (db) return db;
  
  if (!admin.apps || admin.apps.length === 0) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

    if (projectId && clientEmail && privateKey) {
      try {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId,
            clientEmail,
            privateKey: privateKey.replace(/\\n/g, '\n'),
          }),
        });
        db = admin.firestore();
        console.log("Firebase Admin inicializado com sucesso");
      } catch (error) {
        console.error("Erro ao inicializar Firebase Admin:", error);
      }
    } else {
      console.warn("Firebase Admin não inicializado: Variáveis de ambiente ausentes (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL ou FIREBASE_PRIVATE_KEY).");
    }
  } else {
    db = admin.firestore();
  }
  return db;
}

initializeFirebase();

const app = express();

app.use(cors());
app.use(express.json());

// API Route: Webhook Bridge for Asaas
app.post("/api/webhook", async (req, res) => {
  console.log("Recebido Webhook do Asaas:", JSON.stringify(req.body, null, 2));
  
  const data = req.body;

  // Se for um evento de pagamento e o CPF estiver faltando, tentamos buscar no cadastro do cliente
  if ((data.event === 'PAYMENT_RECEIVED' || data.event === 'PAYMENT_CONFIRMED') && data.payment && !data.payment.cpfCnpj && data.payment.customer) {
    try {
      console.log(`Buscando CPF para o cliente ${data.payment.customer}...`);
      
      // Tentamos primeiro em PRODUÇÃO
      let customerResponse = await fetch(`https://www.asaas.com/api/v3/customers/${data.payment.customer}`, {
        headers: { "access_token": ASAAS_API_KEY }
      });

      // Se não encontrar na produção (404 ou erro), tentamos no SANDBOX com a chave de Sandbox
      if (!customerResponse.ok) {
        console.log("Não encontrado na Produção, tentando no Sandbox...");
        customerResponse = await fetch(`https://sandbox.asaas.com/api/v3/customers/${data.payment.customer}`, {
          headers: { "access_token": ASAAS_SANDBOX_API_KEY }
        });
      }

      if (customerResponse.ok) {
        const customerData = await customerResponse.json() as any;
        if (customerData.cpfCnpj) {
          data.payment.cpfCnpj = customerData.cpfCnpj;
          console.log(`CPF encontrado e adicionado: ${customerData.cpfCnpj}`);
        }
      }
    } catch (error) {
      console.error("Erro ao buscar CPF do cliente no Asaas:", error);
    }
  }

  // Lógica de atualização direta no Firebase
  if ((data.event === 'PAYMENT_RECEIVED' || data.event === 'PAYMENT_CONFIRMED') && data.payment && data.payment.cpfCnpj) {
    if (!db) {
      db = initializeFirebase();
    }

    if (!db) {
      console.error("Firebase Admin não inicializado. Pulando atualização direta.");
    } else {
      try {
        const cpf = data.payment.cpfCnpj.replace(/\D/g, '');
        const description = data.payment.description || "";
        const amountPaid = data.payment.value;

        console.log(`Iniciando conciliação Firebase para CPF: ${cpf} e Descrição: ${description}`);

        // 1. Buscar todas as viagens para encontrar a correspondente
        const tripsSnapshot = await db.collection("trips").get();
        let targetTrip: any = null;

        for (const doc of tripsSnapshot.docs) {
          const trip = doc.data();
          // Verifica se o título da viagem está contido na descrição do Asaas (ou vice-versa)
          if (description.toLowerCase().includes(trip.title.toLowerCase()) || 
              trip.title.toLowerCase().includes(description.toLowerCase())) {
            targetTrip = { id: doc.id, ...trip };
            break;
          }
        }

        if (targetTrip) {
          console.log(`Viagem encontrada: ${targetTrip.title} (ID: ${targetTrip.id})`);

          // 2. Buscar a inscrição do aluno pelo CPF do pagador e ID da viagem
          const regsRef = db.collection("registrations");
          const q = regsRef.where("tripId", "==", targetTrip.id);
          const regsSnapshot = await q.get();

          const cleanCpf = data.payment.cpfCnpj.replace(/\D/g, '');
          const regDoc = regsSnapshot.docs.find(doc => {
            const regCpf = (doc.data().payer?.cpf || "").replace(/\D/g, '');
            return regCpf === cleanCpf;
          });

          if (regDoc) {
            const regData = regDoc.data();
            
            const currentPaid = regData.financial?.paidAmount || 0;
            const newTotalPaid = currentPaid + amountPaid;
            
            let newStatus = "PENDENTE";
            if (newTotalPaid >= targetTrip.totalPrice) {
              newStatus = "PAGO";
            }

            await regDoc.ref.update({
              "financial.paidAmount": newTotalPaid,
              "financial.status": newStatus,
              "updatedAt": admin.firestore.FieldValue.serverTimestamp()
            });

            console.log(`Firebase atualizado com sucesso para o aluno: ${regData.student?.name}. Novo total: ${newTotalPaid}`);
          } else {
            console.log("Nenhuma inscrição encontrada para este CPF nesta viagem no Firebase.");
          }
        } else {
          console.log("Nenhuma viagem correspondente encontrada no Firebase para esta descrição.");
        }
      } catch (error) {
        console.error("Erro ao atualizar Firebase:", error);
      }
    }
  }

  try {
    // Repassamos para o Google Sheets como backup
    await fetch(GOOGLE_SHEETS_URL, {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
    console.log("Sucesso ao repassar para o Google Sheets");
    res.status(200).send("OK");
  } catch (error) {
    console.error("Erro ao repassar para o Google Sheets:", error);
    res.status(200).send("OK");
  }
});

// Rota para consultar pagamento diretamente no Asaas (Plano B)
app.get("/api/check-payment/:id", async (req, res) => {
  const paymentId = req.params.id;
  try {
    const response = await fetch(`https://www.asaas.com/api/v3/payments/${paymentId}`, {
      headers: { "access_token": ASAAS_API_KEY }
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Erro ao consultar Asaas:", error);
    res.status(500).json({ error: "Erro ao consultar Asaas" });
  }
});

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Webhook Bridge is active", asaas_key: "loaded" });
});

// Configuração para ambiente local vs produção
const distPath = path.join(__dirname, "dist");
if (fs.existsSync(distPath)) {
  // Em produção, servimos os arquivos estáticos
  app.use(express.static("dist"));
  console.log("Servindo arquivos estáticos de /dist");
} else {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
  console.log("Vite middleware carregado");
}

const PORT = 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});

export default app;
