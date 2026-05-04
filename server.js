const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Лог запросов для отладки
app.use((req, res, next) => {
    console.log(req.method, req.url, req.body);
    next();
});

// Подключение к MySQL
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'admin',
    database: 'fashion_store'
});

db.connect(err => {
    if (err) {
        console.error('Ошибка подключения к БД:', err);
        return;
    }
    console.log('Подключено к базе данных MySQL');
});

// Регистрация пользователя
app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Заполни все поля' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const query = 'INSERT INTO users (email, password) VALUES (?, ?)';

        db.query(query, [email, hashedPassword], (err) => {
            if (err) {
                console.error('Ошибка регистрации:', err);

                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ message: 'Пользователь уже существует' });
                }

                return res.status(500).json({ message: 'Ошибка сервера: ' + err.message });
            }

            return res.status(201).json({ message: 'Регистрация успешна' });
        });
    } catch (err) {
        console.error('Ошибка bcrypt:', err);
        return res.status(500).json({ message: 'Ошибка хеширования пароля' });
    }
});

// Вход пользователя
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Заполни все поля' });
    }

    const query = 'SELECT * FROM users WHERE email = ?';

    db.query(query, [email], async (err, results) => {
        if (err) {
            console.error('Ошибка входа:', err);
            return res.status(500).json({ message: 'Ошибка сервера: ' + err.message });
        }

        if (results.length === 0) {
            return res.status(400).json({ message: 'Пользователь не найден' });
        }

        const user = results[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({ message: 'Неверный пароль' });
        }

        return res.json({
            message: 'Вход выполнен успешно',
            user: {
                id: user.id,
                email: user.email
            }
        });
    });
});
// Каталог: вывод товаров + поиск + сортировка
app.get('/api/products', (req, res) => {
    const search = req.query.search || '';
    const sort = req.query.sort || 'new';

    const allowedSorts = {
        new: 'created_at DESC',
        old: 'created_at ASC',
        price_asc: 'price ASC',
        price_desc: 'price DESC',
        name_asc: 'name ASC',
        name_desc: 'name DESC'
    };

    const orderBy = allowedSorts[sort] || allowedSorts.new;

    const query = `
        SELECT id, name, description, category, price, image_url, created_at
        FROM products
        WHERE name LIKE ? OR description LIKE ?
        ORDER BY ${orderBy}
    `;

    db.query(query, [`%${search}%`, `%${search}%`], (err, results) => {
        if (err) {
            console.error('Ошибка получения товаров:', err);
            return res.status(500).json({ message: 'Ошибка сервера: ' + err.message });
        }

        return res.json(results);
    });
});

app.listen(3000, () => {
    console.log('Сервер запущен на http://localhost:3000');
});
