// ===== Helpers de data e formatação =====
function toISOFromInput(val) {
  if (!val) return null;
  // <input type="date"> já entrega YYYY-MM-DD
  return new Date(val + "T00:00:00").toISOString();
}
function fromISOToInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function formatDateBR(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleDateString("pt-BR");
}
function calcIdade(isoNascimento) {
  if (!isoNascimento) return null;
  const d = new Date(isoNascimento);
  if (isNaN(d)) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - d.getFullYear();
  const m = hoje.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < d.getDate())) idade--;
  return idade;
}

// ===== Máscaras (usa masks.js se existir; senão fallback simples) =====
const Masks = window.Masks || {
  cpf: (v) => {
    return v
      .replace(/\D/g, "")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  },
  telefone: (v) => {
    v = v.replace(/\D/g, "");
    if (v.length <= 10) {
      return v.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
    }
    return v.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
  },
  email: (v) => v.trim(), // não mascara, só sanitiza leve
};

// Aplica máscara ao digitar
["cpf", "telefone", "email"].forEach((id) => {
  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === id) {
      const f = Masks[id];
      if (typeof f === "function") e.target.value = f(e.target.value || "");
    }
  });
});

// ===== DOM =====
const tbody = document.querySelector("#tabela tbody");
const form = document.getElementById("formPaciente");
const btnCancelar = document.getElementById("btnCancelar");
const idField = document.getElementById("pacienteId");

const fields = {
  nome: document.getElementById("nome"),
  cpf: document.getElementById("cpf"),
  email: document.getElementById("email"),
  telefone: document.getElementById("telefone"),
  dataNascimento: document.getElementById("dataNascimento"),
  endereco: document.getElementById("endereco"),
  alergias: document.getElementById("alergias"),
  observacoes: document.getElementById("observacoes"),
  ultimaConsulta: document.getElementById("ultimaConsulta"),
  proximaConsulta: document.getElementById("proximaConsulta"),
};

function limparForm() {
  idField.value = "";
  Object.values(fields).forEach((el) => (el.value = ""));
}

async function listar() {
  const res = await fetch("/api/pacientes");
  const lista = await res.json();

  // Reforça ordenação (caso o back mude)
  const toTime = (s) => (s ? new Date(s).getTime() : Infinity);
  lista.sort((a, b) => toTime(a.proximaConsulta) - toTime(b.proximaConsulta));

  tbody.innerHTML = "";
  for (const p of lista) {
    const idade = p.idade ?? calcIdade(p.dataNascimento);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${p.nome || ""}</td>
      <td>${Masks.cpf(p.cpf || "")}</td>
      <td>${p.email || ""}</td>
      <td>${Masks.telefone(p.telefone || "")}</td>
      <td>${idade ?? ""}</td>
      <td>${formatDateBR(p.ultimaConsulta)}</td>
      <td>${formatDateBR(p.proximaConsulta)}</td>
      <td>${p.endereco || ""}</td>
      <td>
        <button class="link" data-editar="${p._id}">Editar</button>
        <button class="link danger" data-excluir="${p._id}">Excluir</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

async function criar(p) {
  const res = await fetch("/api/pacientes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(p),
  });
  if (!res.ok) throw new Error((await res.json()).error || "Falha ao criar");
  return res.json();
}

async function atualizar(id, p) {
  const res = await fetch(`/api/pacientes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(p),
  });
  if (!res.ok) throw new Error((await res.json()).error || "Falha ao atualizar");
  return res.json();
}

async function excluir(id) {
  const res = await fetch(`/api/pacientes/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) {
    throw new Error((await res.json()).error || "Falha ao excluir");
  }
}

// Submit (criar/editar)
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = idField.value || null;

  const payload = {
    nome: fields.nome.value.trim(),
    cpf: fields.cpf.value.trim(),
    email: fields.email.value.trim(),
    telefone: fields.telefone.value.trim(),
    dataNascimento: fields.dataNascimento.value || null,
    endereco: fields.endereco.value.trim(),
    alergias: fields.alergias.value.trim(),
    observacoes: fields.observacoes.value.trim(),
    ultimaConsulta: fields.ultimaConsulta.value || null,
    proximaConsulta: fields.proximaConsulta.value || null,
  };

  // calcula idade no front (opcional)
  payload.idade = calcIdade(toISOFromInput(payload.dataNascimento));

  try {
    if (id) await atualizar(id, payload);
    else await criar(payload);
    limparForm();
    await listar();
  } catch (err) {
    alert(err.message);
  }
});

btnCancelar.addEventListener("click", limparForm);

// Editar / Excluir (delegação)
tbody.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const id = btn.dataset.editar || btn.dataset.excluir;

  if (btn.dataset.editar) {
    const res = await fetch(`/api/pacientes/${id}`);
    if (!res.ok) return alert("Falha ao buscar paciente");
    const p = await res.json();

    idField.value = p._id;
    fields.nome.value = p.nome || "";
    fields.cpf.value = p.cpf || "";
    fields.email.value = p.email || "";
    fields.telefone.value = p.telefone || "";
    fields.dataNascimento.value = fromISOToInput(p.dataNascimento);
    fields.endereco.value = p.endereco || "";
    fields.alergias.value = p.alergias || "";
    fields.observacoes.value = p.observacoes || "";
    fields.ultimaConsulta.value = fromISOToInput(p.ultimaConsulta);
    fields.proximaConsulta.value = fromISOToInput(p.proximaConsulta);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (btn.dataset.excluir) {
    if (!confirm("Confirma a exclusão deste paciente?")) return;
    try {
      await excluir(id);
      await listar();
    } catch (err) {
      alert(err.message);
    }
  }
});

// Inicializa
document.addEventListener("DOMContentLoaded", listar);
