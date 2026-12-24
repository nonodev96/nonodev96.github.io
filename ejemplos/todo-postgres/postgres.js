const waitPort = require('wait-port');
const { Pool } = require('pg');

const {
    POSTGRES_HOST: host,
    POSTGRES_USER: user = 'postgres',
    POSTGRES_PASSWORD: password,
    POSTGRES_DB: database = user,
} = process.env;

let pool;

async function init() {
    await waitPort({ host, port: 5432, timeout: 10000, waitForDns: true });

    pool = new Pool({ host, user, password, database, max: 5 });
    // Sin esto, una conexión que se corta en reposo tumba la aplicación.
    pool.on('error', (err) => console.error(err));

    await pool.query(
        'CREATE TABLE IF NOT EXISTS todo_items (id varchar(36), name varchar(255), completed boolean)',
    );
    console.log(`Connected to postgres db at host ${host}`);
}

async function teardown() {
    await pool.end();
}

async function getItems() {
    const { rows } = await pool.query('SELECT * FROM todo_items');
    return rows;
}

async function getItem(id) {
    const { rows } = await pool.query(
        'SELECT * FROM todo_items WHERE id = $1',
        [id],
    );
    return rows[0];
}

async function storeItem(item) {
    await pool.query(
        'INSERT INTO todo_items (id, name, completed) VALUES ($1, $2, $3)',
        [item.id, item.name, Boolean(item.completed)],
    );
}

async function updateItem(id, item) {
    await pool.query(
        'UPDATE todo_items SET name = $1, completed = $2 WHERE id = $3',
        [item.name, Boolean(item.completed), id],
    );
}

async function removeItem(id) {
    await pool.query('DELETE FROM todo_items WHERE id = $1', [id]);
}

module.exports = {
    init,
    teardown,
    getItems,
    getItem,
    storeItem,
    updateItem,
    removeItem,
};
