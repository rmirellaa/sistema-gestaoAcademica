const express = require("express");
const db = require("../config/database"); // Certifique-se de que o caminho está correto
const router = express.Router();

// Middleware para formatar CPF removendo caracteres especiais
function formatarCpf(cpf) {
  return cpf ? cpf.replace(/[.-]/g, '') : '';
}

// Rota de Login
router.post("/login", (req, res) => {
    let { cpf, senha } = req.body;

    // 1. Validar se CPF e senha foram fornecidos
    if (!cpf || !senha) {
        return res.status(400).json({ erro: "CPF e senha são obrigatórios" });
    }

    cpf = formatarCpf(cpf); // Formata o CPF para a busca no banco

    // 2. Buscar professor no banco
    db.query(
        "SELECT id_professor, nome, cpf, senha FROM professor WHERE cpf = ?",
        [cpf],
        (err, results) => {
            if (err) {
                console.error("Erro ao buscar professor:", err);
                return res.status(500).json({ erro: "Erro interno do servidor" });
            }

            // Verificar se encontrou o professor
            if (results.length === 0) {
                return res.status(401).json({ erro: "Credenciais inválidas (CPF não encontrado)" });
            }

            const professor = results[0];

            // 3. Comparar a senha
            // ATENÇÃO: Em um sistema real, senhas seriam HASHEADAS e comparadas com bcrypt.
            // Para esta atividade, estamos usando comparação de texto simples.
            if (senha !== professor.senha) {
                return res.status(401).json({ erro: "Credenciais inválidas (senha incorreta)" });
            }

            // 4. Criar sessão se as credenciais estiverem corretas
            req.session.professor = {
                id_professor: professor.id_professor,
                nome: professor.nome,
                cpf: professor.cpf,
            };

            // 5. Retornar JSON com sucesso
            res.status(200).json({
                mensagem: "Login realizado com sucesso!",
                professor: {
                    id_professor: professor.id_professor,
                    nome: professor.nome,
                    cpf: professor.cpf,
                },
            });
        }
    );
});

// Rota de Logout
router.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Erro ao destruir a sessão:", err);
            return res.status(500).json({ erro: "Erro ao fazer logout" });
        }
        // Limpar o cookie da sessão no cliente também
        res.clearCookie('connect.sid');
        res.status(200).json({ mensagem: "Logout realizado com sucesso!" });
    });
});

// Rota para verificar o status da sessão (se o usuário está logado)
router.get("/sessao", (req, res) => {
    if (req.session.professor) {
        res.status(200).json({
            logado: true,
            professor: {
                id_professor: req.session.professor.id_professor,
                nome: req.session.professor.nome,
                cpf: req.session.professor.cpf,
            },
        });
    } else {
        res.status(401).json({ logado: false, mensagem: "Nenhum professor logado" });
    }
});

module.exports = router;