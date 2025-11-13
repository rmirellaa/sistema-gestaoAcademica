const express = require("express");
const db = require("../config/database");
const router = express.Router();

// Middleware de autenticação
function verificarAutenticacao(req, res, next) {
  if (req.session.professor) {
    next();
  } else {
    res.status(401).json({ erro: "Não autorizado. Faça login para acessar." });
  }
}

// Rota: Listar todas as disciplinas
router.get("/", verificarAutenticacao, (req, res) => {
  const query = "SELECT id_disciplina, nome, carga_horaria FROM disciplina ORDER BY nome ASC";
  db.query(query, (err, results) => {
    if (err) {
      console.error("Erro ao listar disciplinas:", err);
      return res.status(500).json({ erro: "Erro interno do servidor." });
    }
    res.status(200).json(results);
  });
});

// Rota: Buscar disciplinas por nome
router.get("/buscar", verificarAutenticacao, (req, res) => {
  const termo = req.query.termo;

  if (!termo) {
    return res.redirect("/api/disciplinas");
  }

  const termoBusca = `%${termo}%`;
  const query = "SELECT id_disciplina, nome, carga_horaria FROM disciplina WHERE nome LIKE ? ORDER BY nome ASC";

  db.query(query, [termoBusca], (err, results) => {
    if (err) {
      console.error("Erro ao buscar disciplinas:", err);
      return res.status(500).json({ erro: "Erro interno do servidor." });
    }
    res.status(200).json(results);
  });
});

// Rota: Criar nova disciplina
router.post("/", verificarAutenticacao, (req, res) => {
  const { nome, carga_horaria } = req.body;

  if (!nome || carga_horaria === undefined) {
    return res.status(400).json({ erro: "Nome e carga horária são obrigatórios." });
  }
  if (isNaN(parseInt(carga_horaria)) || parseInt(carga_horaria) <= 0) {
    return res.status(400).json({ erro: "Carga horária deve ser um número inteiro positivo." });
  }

  const query = "INSERT INTO disciplina (nome, carga_horaria) VALUES (?, ?)";
  db.query(query, [nome, parseInt(carga_horaria)], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: "Disciplina com este nome já existe." });
      }
      console.error("Erro ao criar disciplina:", err);
      return res.status(500).json({ erro: "Erro interno do servidor ao criar disciplina." });
    }
    res.status(201).json({ mensagem: "Disciplina cadastrada com sucesso!", id_disciplina: result.insertId });
  });
});

// Rota: Atualizar disciplina existente
router.put("/:id", verificarAutenticacao, (req, res) => {
  const { id } = req.params;
  const { nome, carga_horaria } = req.body;

  if (!nome || carga_horaria === undefined) {
    return res.status(400).json({ erro: "Nome e carga horária são obrigatórios para atualização." });
  }
  if (isNaN(parseInt(carga_horaria)) || parseInt(carga_horaria) <= 0) {
    return res.status(400).json({ erro: "Carga horária deve ser um número inteiro positivo." });
  }

  const query = "UPDATE disciplina SET nome = ?, carga_horaria = ? WHERE id_disciplina = ?";
  db.query(query, [nome, parseInt(carga_horaria), id], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: "Disciplina com este nome já existe." });
      }
      console.error("Erro ao atualizar disciplina:", err);
      return res.status(500).json({ erro: "Erro interno do servidor ao atualizar disciplina." });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Disciplina não encontrada." });
    }
    res.status(200).json({ mensagem: "Disciplina atualizada com sucesso!" });
  });
});

// Rota: Deletar disciplina
router.delete("/:id", verificarAutenticacao, (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM disciplina WHERE id_disciplina = ?";
  db.query(query, [id], (err, result) => {
    if (err) {
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ erro: "Não é possível excluir a disciplina. Existem notas lançadas para ela." });
      }
      console.error("Erro ao deletar disciplina:", err);
      return res.status(500).json({ erro: "Erro interno do servidor ao deletar disciplina." });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Disciplina não encontrada." });
    }
    res.status(200).json({ mensagem: "Disciplina excluída com sucesso!" });
  });
});

module.exports = router;