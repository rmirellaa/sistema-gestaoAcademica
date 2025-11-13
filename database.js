//Biblioteca mysql2 usada para conectar ao banco de dados MySQL
const mysql = require("mysql2"); 

// Configurações de conexão com o banco de dados MySQL
const connection = mysql.createConnection({ 
  host: "localhost",
  user: "root",
  password: "desenvolvimento", 
  database: "gestao__academica",
});

// Conecta ao banco de dados MySQL
connection.connect((err) => {
  if (err) {
    console.error("Erro ao conectar ao banco de dados:", err);
    return;
  }
  console.log("Conectado ao banco de dados MySQL!");
});

// Exporta a conexão para ser usada em outros arquivos
module.exports = connection;