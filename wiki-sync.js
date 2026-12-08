// wiki-sync.js
const SUPABASE_URL = "https://csfrqbesqyhrrjdkrggs.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_R6w1HAFd2b9xW_GO2Q7M2w_f_7iIrWk";

const WikiSync = {
  headers(prefer = "return=representation") {
    return {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
      "Prefer": prefer
    };
  },
  async loadDoc(docKey, fallbackPayload) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/wiki_docs?doc_key=eq.${encodeURIComponent(docKey)}&select=payload,updated_at`,
        { headers: this.headers() }
      );
      if (!res.ok) throw new Error("load error");
      const rows = await res.json();
      return (rows && rows[0] && rows[0].payload) ? rows[0].payload : fallbackPayload;
    } catch (e) {
      return fallbackPayload;
    }
  },
  async saveDocAndRevision(docKey, payload, editor, summary, timeStr) {
    const upsertRes = await fetch(
      `${SUPABASE_URL}/rest/v1/wiki_docs?on_conflict=doc_key`,
      {
        method: "POST",
        headers: this.headers("resolution=merge-duplicates,return=representation"),
        body: JSON.stringify({ doc_key: docKey, payload, updated_at: new Date().toISOString() })
      }
    );
    if (!upsertRes.ok) throw new Error("save error");
    const rev = {
      id: `${docKey}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      doc_key: docKey,
      created_at_str: timeStr,
      editor: (editor || "익명 편집자").trim(),
      summary: (summary || "문서 수정").trim(),
      snapshot: payload
    };
    const revRes = await fetch(
      `${SUPABASE_URL}/rest/v1/wiki_revisions`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(rev)
      }
    );
    if (!revRes.ok) throw new Error("history error");
    return rev;
  },
  async loadRevisions(docKey, limit = 30) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/wiki_revisions?doc_key=eq.${encodeURIComponent(docKey)}&order=created_at.desc&limit=${limit}`,
        { headers: this.headers() }
      );
      if (!res.ok) return [];
      const rows = await res.json();
      return rows.map(r => ({
        id: r.id,
        time: r.created_at_str,
        editor: r.editor,
        summary: r.summary,
        snapshot: r.snapshot
      }));
    } catch (e) {
      return [];
    }
  }
};
