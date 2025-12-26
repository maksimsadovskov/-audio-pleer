# Инструкция по отправке кода на GitHub

## Через командную строку (если git установлен):

Выполните эти команды в терминале в папке `express-backend`:

```bash
# 1. Инициализация git (если еще не сделано)
git init

# 2. Добавление remote репозитория
git remote add origin https://github.com/maks1973-1973/audio-pleer.git

# 3. Добавление всех файлов
git add .

# 4. Создание коммита
git commit -m "Initial commit: audio player project"

# 5. Отправка на GitHub
git push -u origin main
```

Если ветка называется `master` вместо `main`:
```bash
git push -u origin master
```

## Через GitHub Desktop:

1. Откройте GitHub Desktop
2. File → Add Local Repository
3. Выберите папку `express-backend`
4. Введите commit message: "Initial commit: audio player project"
5. Нажмите "Commit to main"
6. Нажмите "Push origin"

## Что должно быть в репозитории:

- ✅ Весь исходный код (`src/`)
- ✅ Backend файлы (`server.js`, `controllers/`, `models/`, `routes/`)
- ✅ Конфигурационные файлы (`package.json`, `tsconfig.json`, `webpack.config.js`)
- ✅ `README.md`
- ✅ `.gitignore`
- ✅ `index.html`
- ✅ Данные (`data/tracks.js`)
- ❌ НЕ нужно: `node_modules/`, `dist/` (они в .gitignore)

