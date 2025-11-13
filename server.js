const express = require("express");
const session = require("express-session");
const path = require("path");
const authRoutes = require("./routes/auth");
const alunosRoutes = require("./routes/alunos");
const disciplinasRoutes = require("./routes/disciplinas");
const notasRoutes = require("./routes/notas");


const app = express();
const PORT = 3000;

// Middlewares básicos
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuração da sessão
app.use(
  session({
    secret: "chave-secreta-notas", 
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 3600000, // Tempo de vida do cookie da sessão em milissegundos (1 hora)
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production'
    },
  })
);

// Servir arquivos estáticos do frontend
app.use(express.static(path.join(__dirname, "../frontend")));

// Registrar as rotas de autenticação
app.use("/api/auth", authRoutes);
app.use("/api/alunos", alunosRoutes);
app.use("/api/disciplinas", disciplinasRoutes);
app.use("/api/notas", notasRoutes);
app.use("/api/professores", require("./routes/professores"));



// Rota de teste (redireciona para a página de login)
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend", "login.html"));
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🔥 Servidor rodando em: http://localhost:${PORT}`);
  console.log(`Acesse a página de login em http://localhost:${PORT}`);
});