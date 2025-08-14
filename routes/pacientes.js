const express = require("express");
const router = express.Router();
const { db } = require("../db");


// Normaliza datas para ISO (ou null)
function isoOrNull(d) {
  if (!d) return null;
  // Aceita "YYYY-MM-DD" (input date) ou "DD/MM/YYYY"
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date(d).toISOString();
  const m = d.match(/^(\d{2})[\/.-](\d{2})[\/.-](\d{4})$/);
  if (m) return new Date(`${m[3]}-${m[2]}-${m[1]}T00:00:00`).toISOString();
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? null : dt.toISOString();
}

// LISTAR (ordenando por próxima consulta mais próxima; nulos por último)
router.get("/", (req, res) => {
  db.find({})
    .exec((err, docs) => {
      if (err) return res.status(500).json({ error: "Erro ao listar" });

      const toTime = (s) => (s ? new Date(s).getTime() : Infinity);
      docs.sort((a, b) => toTime(a.proximaConsulta) - toTime(b.proximaConsulta));
      res.json(docs);
    });
});

// BUSCAR por id
router.get("/:id", (req, res) => {
  db.findOne({ _id: req.params.id }, (err, doc) => {
    if (err) return res.status(500).json({ error: "Erro ao buscar" });
    if (!doc) return res.status(404).json({ error: "Paciente não encontrado" });
    res.json(doc);
  });
});

// CRIAR
router.post("/", (req, res) => {
  const b = req.body || {};
  const now = new Date().toISOString();

  const doc = {
    nome: b.nome || "",
    cpf: b.cpf || "",
    email: b.email || "",
    telefone: b.telefone || "",
    dataNascimento: isoOrNull(b.dataNascimento),
    idade: b.idade ?? null,          // pode vir do front (calculada)
    endereco: b.endereco || "",
    alergias: b.alergias || "",
    observacoes: b.observacoes || "",
    ultimaConsulta: isoOrNull(b.ultimaConsulta),
    proximaConsulta: isoOrNull(b.proximaConsulta),
    createdAt: now,
    updatedAt: now,
  };

  db.insert(doc, (err, saved) => {
    if (err) return res.status(500).json({ error: "Erro ao salvar" });
    res.status(201).json(saved);
  });
});

// ATUALIZAR
router.put("/:id", (req, res) => {
  const b = req.body || {};

  const set = {
    nome: b.nome ?? undefined,
    cpf: b.cpf ?? undefined,
    email: b.email ?? undefined,
    telefone: b.telefone ?? undefined,
    dataNascimento: b.dataNascimento !== undefined ? isoOrNull(b.dataNascimento) : undefined,
    idade: b.idade ?? undefined,
    endereco: b.endereco ?? undefined,
    alergias: b.alergias ?? undefined,
    observacoes: b.observacoes ?? undefined,
    ultimaConsulta: b.ultimaConsulta !== undefined ? isoOrNull(b.ultimaConsulta) : undefined,
    proximaConsulta: b.proximaConsulta !== undefined ? isoOrNull(b.proximaConsulta) : undefined,
    updatedAt: new Date().toISOString(),
  };

  // remove undefineds
  Object.keys(set).forEach(k => set[k] === undefined && delete set[k]);

  db.update(
    { _id: req.params.id },
    { $set: set },
    { returnUpdatedDocs: true },
    (err, num, updated) => {
      if (err) return res.status(500).json({ error: "Erro ao atualizar" });
      if (!updated) return res.status(404).json({ error: "Paciente não encontrado" });
      res.json(updated);
    }
  );
});

// EXCLUIR
router.delete("/:id", (req, res) => {
  db.remove({ _id: req.params.id }, {}, (err, num) => {
    if (err) return res.status(500).json({ error: "Erro ao excluir" });
    if (!num) return res.status(404).json({ error: "Paciente não encontrado" });
    res.status(204).send();
  });
});

module.exports = router;
