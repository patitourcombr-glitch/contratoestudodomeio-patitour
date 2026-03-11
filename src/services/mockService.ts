import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy 
} from "firebase/firestore";
import { db } from "../firebase";
import { Trip, StudentRegistration, PaymentStatus } from '../types';

// URL do Google Apps Script atualizada
const GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbxMt85mSvEorEc3vkN57yB19EPfRqYwsx-6miIPHYZXVb6Nx_x_OQG52ppsZzAhENguPg/exec"; 

class FirebaseService {
  private tripsCol = collection(db, "trips");
  private regsCol = collection(db, "registrations");

  async createTrip(trip: Trip): Promise<void> {
    await setDoc(doc(this.tripsCol, trip.id), trip);
  }

  async updateTrip(updatedTrip: Trip): Promise<void> {
    await updateDoc(doc(this.tripsCol, updatedTrip.id), { ...updatedTrip });
  }

  async deleteTrip(tripId: string): Promise<void> {
    await deleteDoc(doc(this.tripsCol, tripId));
  }

  async getTrips(): Promise<Trip[]> {
    const snapshot = await getDocs(this.tripsCol);
    return snapshot.docs.map(doc => doc.data() as Trip);
  }

  async getTrip(id: string): Promise<Trip | undefined> {
    const docRef = doc(this.tripsCol, id);
    const snap = await getDoc(docRef);
    return snap.exists() ? (snap.data() as Trip) : undefined;
  }

  async registerStudent(reg: StudentRegistration): Promise<void> {
    // 1. Salva no Firebase
    await setDoc(doc(this.regsCol, reg.id), reg);
    
    // 2. Envia para o Google Sheets via Apps Script
    if (GOOGLE_SHEETS_URL) {
      try {
        const trip = await this.getTrip(reg.tripId);
        await fetch(GOOGLE_SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'CREATE',
            ...reg,
            tripTitle: trip?.title || 'Viagem desconhecida',
            tripSchool: trip?.school || 'Escola desconhecida',
            tripTotalPrice: trip?.totalPrice || 0
          })
        });
      } catch (e) {
        console.error("Erro ao enviar para Google Sheets:", e);
      }
    }
  }

  async getRegistrationsByTrip(tripId: string): Promise<StudentRegistration[]> {
    const q = query(this.regsCol, where("tripId", "==", tripId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as StudentRegistration);
  }

  async getAllRegistrations(): Promise<StudentRegistration[]> {
    const snapshot = await getDocs(this.regsCol);
    return snapshot.docs.map(doc => doc.data() as StudentRegistration);
  }

  async deleteRegistration(regId: string): Promise<void> {
    await deleteDoc(doc(this.regsCol, regId));
  }

  async updateRegistrationPayment(regId: string, status: PaymentStatus, amount: number): Promise<void> {
    // 1. Atualiza no Firebase
    const docRef = doc(this.regsCol, regId);
    await updateDoc(docRef, {
      "financial.status": status,
      "financial.paidAmount": amount
    });

    // 2. Sincroniza com Google Sheets
    if (GOOGLE_SHEETS_URL) {
      try {
        const regSnap = await getDoc(docRef);
        if (regSnap.exists()) {
          const reg = regSnap.data() as StudentRegistration;
          await fetch(GOOGLE_SHEETS_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'UPDATE_PAYMENT',
              registrationId: reg.id,
              studentCpf: reg.student.cpf,
              payerCpf: reg.payer.cpf,
              paidAmount: amount,
              status: status
            })
          });
        }
      } catch (e) {
        console.error("Erro ao sincronizar pagamento com Sheets:", e);
      }
    }
  }

  async updateRegistration(updatedReg: StudentRegistration): Promise<void> {
    const docRef = doc(this.regsCol, updatedReg.id);
    await updateDoc(docRef, { ...updatedReg });
    
    if (GOOGLE_SHEETS_URL) {
      try {
        await fetch(GOOGLE_SHEETS_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'UPDATE_PAYMENT',
            registrationId: updatedReg.id,
            studentCpf: updatedReg.student.cpf,
            payerCpf: updatedReg.payer.cpf,
            paidAmount: updatedReg.financial.paidAmount,
            status: updatedReg.financial.status
          })
        });
      } catch (e) {}
    }
  }

  async processAsaasStatement(
    payments: { 
      id: string, 
      payerCpf: string, 
      amount: number, 
      description: string, 
      payerName: string, 
      installment: string,
      meta?: {
        formaPgto: string;
        tipoCobranca: string;
        dataPagamento: string;
        numFatura: string;
        dataConfirmacao: string;
      }
    }[],
    onProgress?: (current: number, total: number) => void
  ): Promise<{ success: number, ignored: number, notFound: number }> {
    let success = 0;
    let ignored = 0;
    let notFound = 0;

    const allRegs = await this.getAllRegistrations();
    const allTrips = await this.getTrips();
    const total = payments.length;

    for (let i = 0; i < total; i++) {
      const payment = payments[i];
      if (onProgress) onProgress(i + 1, total);

      const cleanPayerCpf = payment.payerCpf.replace(/\D/g, '');
      
      // 1. Encontrar todas as inscrições que batem com o CPF do pagador
      const cpfMatches = allRegs.filter(r => r.payer.cpf.replace(/\D/g, '') === cleanPayerCpf);

      if (cpfMatches.length === 0) {
        notFound++;
        continue;
      }

      // HIERARQUIA DO MATCH (Passo 3):
      // 1. Situação (Já filtrada no frontend)
      // 2. ID (Verificado abaixo para duplicidade)
      // 3. CPF (Encontrado acima em cpfMatches)
      
      // Se houver mais de uma inscrição para o mesmo CPF, precisamos desempatar usando:
      // 4. Numero do boleto (installment)
      // 5. Descricao
      // 6. Numero da fatura (meta.numFatura)

      let targetReg = null;

      if (cpfMatches.length === 1) {
        // Se só tem um, é ele.
        targetReg = cpfMatches[0];
      } else {
        // Se houver múltiplos, tentamos desempate técnico
        const normalize = (str: string) => {
          if (!str) return "";
          return str.toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "")
            .trim();
        };

        const fullContext = `${payment.description} ${payment.installment} ${payment.meta?.numFatura || ''}`.trim();
        const normalizedContext = normalize(fullContext);

        // Tentativa A: Buscar Nome do Aluno no contexto da linha (Descrição/Boleto/Fatura)
        const studentMatch = cpfMatches.filter(r => normalizedContext.includes(normalize(r.student.name)));
        if (studentMatch.length === 1) {
          targetReg = studentMatch[0];
        } else {
          // Tentativa B: Buscar Nome da Viagem no contexto da linha
          const tripMatch = cpfMatches.filter(r => {
            const trip = allTrips.find(t => t.id === r.tripId);
            return trip && normalizedContext.includes(normalize(trip.title));
          });
          if (tripMatch.length === 1) {
            targetReg = tripMatch[0];
          } else {
            // Tentativa C: Se ainda houver dúvida, pegamos o que está PENDENTE e é mais antigo
            const pendingRegs = cpfMatches.filter(r => r.financial.status !== PaymentStatus.PAID);
            if (pendingRegs.length > 0) {
              targetReg = pendingRegs.sort((a, b) => a.createdAt - b.createdAt)[0];
            } else {
              targetReg = cpfMatches[0];
            }
          }
        }
      }

      if (!targetReg) {
        notFound++;
        continue;
      }

      // 2. ID + Parcela + Fatura (Verificação de duplicidade combinada)
      // Blindagem: Uma linha nunca é igual a outra se a combinação desses fatores mudar.
      const processedIds = Array.isArray(targetReg.processedPaymentIds) ? targetReg.processedPaymentIds : [];
      const compositeKey = `${payment.id}_${payment.installment}_${payment.meta?.numFatura || ''}`.trim();
      
      if (compositeKey && processedIds.includes(compositeKey)) {
        ignored++;
        continue;
      }

      // Atualizar valores
      const newPaidAmount = (targetReg.financial.paidAmount || 0) + payment.amount;
      const trip = allTrips.find(t => t.id === targetReg.tripId);
      const newStatus = trip && newPaidAmount >= trip.totalPrice ? PaymentStatus.PAID : PaymentStatus.PENDING;

      const updatedProcessedIds = [...processedIds, compositeKey];

      await updateDoc(doc(this.regsCol, targetReg.id), {
        "financial.paidAmount": newPaidAmount,
        "financial.status": newStatus,
        "processedPaymentIds": updatedProcessedIds
      });

      // Atualizar memória local para que a próxima linha do mesmo aluno considere o novo saldo
      targetReg.financial.paidAmount = newPaidAmount;
      targetReg.financial.status = newStatus;
      targetReg.processedPaymentIds = updatedProcessedIds;

      // Sincronizar com Sheets
      if (GOOGLE_SHEETS_URL) {
        try {
          await fetch(GOOGLE_SHEETS_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'UPDATE_PAYMENT',
              registrationId: targetReg.id,
              studentCpf: targetReg.student.cpf,
              payerCpf: targetReg.payer.cpf,
              paidAmount: newPaidAmount,
              status: newStatus
            })
          });
        } catch (e) {}
      }

      success++;
    }

    return { success, ignored, notFound };
  }
}

export const mockService = new FirebaseService();
