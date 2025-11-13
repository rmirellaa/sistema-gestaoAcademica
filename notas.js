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

// Rota: Listar todos os lançamentos de notas (com detalhes de aluno, disciplina e professor)
router.get("/", verificarAutenticacao, (req, res) => {
  const query = `
    SELECT
      ln.id_lancamento,
      a.nome AS nome_aluno,
      d.nome AS nome_disciplina,
      p.nome AS nome_professor,
      ln.nota_final,
      DATE_FORMAT(ln.data_lancamento, '%Y-%m-%d') AS data_lancamento,
      ln.id_aluno,       -- Adicionado para facilitar a edição no frontend
      ln.id_disciplina    -- Adicionado para facilitar a edição no frontend
    FROM
      lancamento_nota ln
    JOIN
      aluno a ON ln.id_aluno = a.id_aluno
    JOIN
      disciplina d ON ln.id_disciplina = d.id_disciplina
    JOIN
      professor p ON ln.id_professor = p.id_professor
    ORDER BY
      ln.data_lancamento DESC, a.nome ASC;
  `;
  db.query(query, (err, results) => {
    if (err) {
      console.error("Erro ao listar lançamentos de notas:", err);
      return res.status(500).json({ erro: "Erro interno do servidor." });
    }
    res.status(200).json(results);
  });
});

// Rota: Lançar uma nova nota
router.post("/lancar", verificarAutenticacao, (req, res) => {
  const { id_aluno, id_disciplina, nota_final, data_lancamento } = req.body;
  const id_professor = req.session.professor.id_professor; // ID do professor logado

  // 1. Validar campos obrigatórios
  if (!id_aluno || !id_disciplina || nota_final === undefined || !data_lancamento || !id_professor) {
    return res.status(400).json({ erro: "Campos obrigatórios ausentes: aluno, disciplina, nota final, data de lançamento." });
  }
  // Convertendo para float e validando a nota
  const notaFinalFloat = parseFloat(nota_final);
  if (isNaN(notaFinalFloat) || notaFinalFloat < 0 || notaFinalFloat > 10) {
    return res.status(400).json({ erro: "Nota final deve ser um número entre 0 e 10." });
  }

  // 2. Inserir o novo lançamento de nota
  const query =
    "INSERT INTO lancamento_nota (id_aluno, id_disciplina, id_professor, nota_final, data_lancamento) VALUES (?, ?, ?, ?, ?)";
  db.query(
    query,
    [parseInt(id_aluno), parseInt(id_disciplina), parseInt(id_professor), notaFinalFloat, data_lancamento],
    (err, result) => {
      if (err) {
        console.error("Erro ao lançar nota:", err);
        // Pode ser um erro de chave estrangeira (aluno/disciplina não encontrados)
        if (err.code === 'ER_NO_REFERENCED_ROW_2') {
          return res.status(400).json({ erro: "Aluno ou disciplina não encontrados." });
        }
        return res.status(500).json({ erro: "Erro interno do servidor ao lançar nota." });
      }
      res.status(201).json({ mensagem: "Nota lançada com sucesso!", id_lancamento: result.insertId });
    }
  );
});

// Rota: Atualizar uma nota existente
router.put("/:id", verificarAutenticacao, (req, res) => {
  const { id } = req.params;
  const { id_aluno, id_disciplina, nota_final, data_lancamento } = req.body;
  const id_professor = req.session.professor.id_professor; // ID do professor logado

  if (!id_aluno || !id_disciplina || nota_final === undefined || !data_lancamento || !id_professor) {
    return res.status(400).json({ erro: "Campos obrigatórios ausentes para atualização da nota." });
  }
  // Convertendo para float e validando a nota
  const notaFinalFloat = parseFloat(nota_final);
  if (isNaN(notaFinalFloat) || notaFinalFloat < 0 || notaFinalFloat > 10) {
    return res.status(400).json({ erro: "Nota final deve ser um número entre 0 e 10." });
  }

  const query = "UPDATE lancamento_nota SET id_aluno = ?, id_disciplina = ?, id_professor = ?, nota_final = ?, data_lancamento = ? WHERE id_lancamento = ?";
  db.query(query, [parseInt(id_aluno), parseInt(id_disciplina), parseInt(id_professor), notaFinalFloat, data_lancamento, id], (err, result) => {
    if (err) {
      console.error("Erro ao atualizar nota:", err);
      // Pode ser um erro de chave estrangeira (aluno/disciplina não encontrados)
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ erro: "Aluno ou disciplina não encontrados." });
      }
      return res.status(500).json({ erro: "Erro interno do servidor ao atualizar nota." });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Lançamento de nota não encontrado." });
    }
    res.status(200).json({ mensagem: "Nota atualizada com sucesso!" });
  });
});

// Rota: Deletar um lançamento de nota
router.delete("/:id", verificarAutenticacao, (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM lancamento_nota WHERE id_lancamento = ?";
  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Erro ao deletar lançamento de nota:", err);
      return res.status(500).json({ erro: "Erro interno do servidor ao deletar nota." });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Lançamento de nota não encontrado." });
    }
    res.status(200).json({ mensagem: "Lançamento de nota excluído com sucesso!" });
  });
});

module.exports = router;