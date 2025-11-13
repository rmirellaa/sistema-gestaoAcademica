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

// Middleware para formatar CPF (removendo caracteres especiais)
function formatarCpf(cpf) {
  return cpf ? cpf.replace(/[.-]/g, '') : '';
}

// Rota: Listar todos os alunos
router.get("/", verificarAutenticacao, (req, res) => {
  const query = "SELECT id_aluno, nome, cpf FROM aluno ORDER BY nome ASC";
  db.query(query, (err, results) => {
    if (err) {
      console.error("Erro ao listar alunos:", err);
      return res.status(500).json({ erro: "Erro interno do servidor." });
    }
    res.status(200).json(results);
  });
});

// Rota: Buscar alunos por nome ou CPF
router.get("/buscar", verificarAutenticacao, (req, res) => {
  let termo = req.query.termo;

  if (!termo) {
    return res.redirect("/api/alunos");
  }

  // Se o termo parecer um CPF, formata para busca
  const termoFormatado = termo.replace(/[.-]/g, '');
  const termoBusca = `%${termoFormatado}%`;

  const query = "SELECT id_aluno, nome, cpf FROM aluno WHERE nome LIKE ? OR cpf LIKE ? ORDER BY nome ASC";

  db.query(query, [termoBusca, termoBusca], (err, results) => {
    if (err) {
      console.error("Erro ao buscar alunos:", err);
      return res.status(500).json({ erro: "Erro interno do servidor." });
    }
    res.status(200).json(results);
  });
});


// Rota: Criar novo aluno
router.post("/", verificarAutenticacao, (req, res) => {
  let { nome, cpf } = req.body;

  if (!nome || !cpf) {
    return res.status(400).json({ erro: "Nome e CPF são obrigatórios." });
  }

  cpf = formatarCpf(cpf); // Formata CPF antes de inserir

  const query = "INSERT INTO aluno (nome, cpf) VALUES (?, ?)";
  db.query(query, [nome, cpf], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: "CPF já cadastrado." });
      }
      console.error("Erro ao criar aluno:", err);
      return res.status(500).json({ erro: "Erro interno do servidor ao criar aluno." });
    }
    res.status(201).json({ mensagem: "Aluno cadastrado com sucesso!", id_aluno: result.insertId });
  });
});

// Rota: Atualizar aluno existente
router.put("/:id", verificarAutenticacao, (req, res) => {
  const { id } = req.params;
  let { nome, cpf } = req.body;

  if (!nome || !cpf) {
    return res.status(400).json({ erro: "Nome e CPF são obrigatórios para atualização." });
  }

  cpf = formatarCpf(cpf); // Formata CPF antes de atualizar

  const query = "UPDATE aluno SET nome = ?, cpf = ? WHERE id_aluno = ?";
  db.query(query, [nome, cpf, id], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: "CPF já cadastrado para outro aluno." });
      }
      console.error("Erro ao atualizar aluno:", err);
      return res.status(500).json({ erro: "Erro interno do servidor ao atualizar aluno." });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Aluno não encontrado." });
    }
    res.status(200).json({ mensagem: "Aluno atualizado com sucesso!" });
  });
});

// Rota: Deletar aluno
router.delete("/:id", verificarAutenticacao, (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM aluno WHERE id_aluno = ?";
  db.query(query, [id], (err, result) => {
    if (err) {
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ erro: "Não é possível excluir o aluno. Existem notas lançadas para ele." });
      }
      console.error("Erro ao deletar aluno:", err);
      return res.status(500).json({ erro: "Erro interno do servidor ao deletar aluno." });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Aluno não encontrado." });
    }
    res.status(200).json({ mensagem: "Aluno excluído com sucesso!" });
  });
});

module.exports = router;