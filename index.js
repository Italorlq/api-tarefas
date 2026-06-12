const express = require('express');
const { Pool } = require('pg');
 
const app = express();
app.use(express.json());
 
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'tarefasdb',
});
 
// Tenta conectar ao banco várias vezes antes de desistir
const conectarComRetry = async (tentativas = 10, espera = 3000) => {
  for (let i = 1; i <= tentativas; i++) {
    try {
      await pool.query('SELECT 1');
      console.log('Conectado ao banco de dados!');
      return;
    } catch (erro) {
      console.log(`Tentativa ${i}/${tentativas} falhou. Aguardando ${espera / 1000}s...`);
      if (i === tentativas) throw erro;
      await new Promise((res) => setTimeout(res, espera));
    }
  }
};
 
const criarTabela = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tarefas (
      id SERIAL PRIMARY KEY,
      titulo VARCHAR(200) NOT NULL,
      descricao TEXT,
      concluida BOOLEAN DEFAULT FALSE,
      criada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('Tabela "tarefas" pronta.');
};
 
// GET /
app.get('/', (req, res) => {
  res.json({ mensagem: 'API de Tarefas funcionando!' });
});
 
// GET /tarefas
app.get('/tarefas', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM tarefas ORDER BY id');
    res.json(resultado.rows);
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});
 
// GET /tarefas/:id
app.get('/tarefas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('SELECT * FROM tarefas WHERE id = $1', [id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }
    res.json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});
 
// POST /tarefas
app.post('/tarefas', async (req, res) => {
  try {
    const { titulo, descricao } = req.body;
    if (!titulo) {
      return res.status(400).json({ erro: 'O campo "titulo" é obrigatório.' });
    }
    const resultado = await pool.query(
      'INSERT INTO tarefas (titulo, descricao) VALUES ($1, $2) RETURNING *',
      [titulo, descricao]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});
 
// PUT /tarefas/:id
app.put('/tarefas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { titulo, descricao, concluida } = req.body;
    const resultado = await pool.query(
      'UPDATE tarefas SET titulo = $1, descricao = $2, concluida = $3 WHERE id = $4 RETURNING *',
      [titulo, descricao, concluida, id]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }
    res.json(resultado.rows[0]);
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});
 
// DELETE /tarefas/:id
app.delete('/tarefas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('DELETE FROM tarefas WHERE id = $1 RETURNING *', [id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }
    res.json({ mensagem: 'Tarefa deletada com sucesso.' });
  } catch (erro) {
    res.status(500).json({ erro: erro.message });
  }
});
 
const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  await conectarComRetry();
  await criarTabela();
});
