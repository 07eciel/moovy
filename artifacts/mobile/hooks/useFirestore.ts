import { useEffect, useState, useCallback } from "react";
import {
  collection,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  Timestamp,
  DocumentData,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

// ─── Types ───────────────────────────────────────────────

export interface City {
  id: string;
  nom: string;
  pays?: string;
}

export interface Ligne {
  id: string;
  numero: string;
  nom: string;
  cityId: string;
  cityNom?: string;
  arrets: string[];
  horaires: string[];
  createdAt?: string;
}

export interface Contribution {
  id: string;
  type: "correction" | "ajout" | "suppression";
  content: string;
  userId?: string;
  userName: string;
  deviceId?: string;
  ligneId?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

// ─── Cities ──────────────────────────────────────────────

export function useGetCities() {
  const [data, setData] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    getDocs(collection(db, "cities"))
      .then((snap) => {
        setData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as City)));
      })
      .catch(setError)
      .finally(() => setIsLoading(false));
  }, []);

  return { data, isLoading, error };
}

// ─── Lignes ──────────────────────────────────────────────

export function useGetLignes(params?: { cityId?: string; q?: string }) {
  const [data, setData] = useState<Ligne[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      let q = query(collection(db, "lignes"), orderBy("numero"));
      if (params?.cityId) {
        q = query(collection(db, "lignes"), where("cityId", "==", params.cityId), orderBy("numero"));
      }
      const snap = await getDocs(q);
      let result = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Ligne));
      if (params?.q) {
        const lower = params.q.toLowerCase();
        result = result.filter(
          (l) =>
            l.numero?.toLowerCase().includes(lower) ||
            l.nom?.toLowerCase().includes(lower)
        );
      }
      setData(result);
    } catch (e) {
      setError(e as Error);
    } finally {
      setIsLoading(false);
    }
  }, [params?.cityId, params?.q]);

  useEffect(() => { refresh(); }, [refresh]);

  return { data, isLoading, error, refresh };
}

export function useGetLigne(id: string) {
  const [data, setData] = useState<Ligne | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, "lignes", id))
      .then((snap) => {
        if (snap.exists()) setData({ id: snap.id, ...snap.data() } as Ligne);
      })
      .catch(setError)
      .finally(() => setIsLoading(false));
  }, [id]);

  return { data, isLoading, error };
}

export function useCreateLigne() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  async function mutateAsync(data: Omit<Ligne, "id" | "createdAt">) {
    setIsLoading(true);
    try {
      const ref = await addDoc(collection(db, "lignes"), {
        ...data,
        createdAt: new Date().toISOString(),
      });
      return { id: ref.id, ...data };
    } catch (e) {
      setError(e as Error);
      throw e;
    } finally {
      setIsLoading(false);
    }
  }

  return { mutateAsync, isLoading, error };
}

export function useUpdateLigne() {
  const [isLoading, setIsLoading] = useState(false);

  async function mutateAsync({ id, ...data }: Partial<Ligne> & { id: string }) {
    setIsLoading(true);
    try {
      await updateDoc(doc(db, "lignes", id), data);
    } finally {
      setIsLoading(false);
    }
  }

  return { mutateAsync, isLoading };
}

export function useDeleteLigne() {
  const [isLoading, setIsLoading] = useState(false);

  async function mutateAsync(id: string) {
    setIsLoading(true);
    try {
      await deleteDoc(doc(db, "lignes", id));
    } finally {
      setIsLoading(false);
    }
  }

  return { mutateAsync, isLoading };
}

// ─── Contributions ───────────────────────────────────────

export function useGetContributions(params?: { status?: string; userId?: string }) {
  const [data, setData] = useState<Contribution[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      let q = query(collection(db, "contributions"), orderBy("createdAt", "desc"));
      if (params?.status) {
        q = query(
          collection(db, "contributions"),
          where("status", "==", params.status),
          orderBy("createdAt", "desc")
        );
      } else if (params?.userId) {
        q = query(
          collection(db, "contributions"),
          where("userId", "==", params.userId),
          orderBy("createdAt", "desc")
        );
      }
      const snap = await getDocs(q);
      setData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Contribution)));
    } finally {
      setIsLoading(false);
    }
  }, [params?.status, params?.userId]);

  useEffect(() => { refresh(); }, [refresh]);

  return { data, isLoading, refresh };
}

export function useCreateContribution() {
  const [isLoading, setIsLoading] = useState(false);

  async function mutateAsync(data: Omit<Contribution, "id" | "createdAt" | "status">) {
    setIsLoading(true);
    try {
      const ref = await addDoc(collection(db, "contributions"), {
        ...data,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
      return { id: ref.id };
    } finally {
      setIsLoading(false);
    }
  }

  return { mutateAsync, isLoading };
}

export function useUpdateContribution() {
  const [isLoading, setIsLoading] = useState(false);

  async function mutateAsync({ id, ...data }: Partial<Contribution> & { id: string }) {
    setIsLoading(true);
    try {
      await updateDoc(doc(db, "contributions", id), data);
    } finally {
      setIsLoading(false);
    }
  }

  return { mutateAsync, isLoading };
}
