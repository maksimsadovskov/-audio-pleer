const jwt = require("jsonwebtoken");
const secretKey = "your_secret_key";

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  console.log("authMiddleware: Authorization header =", authHeader ? `${authHeader.substring(0, 20)}...` : "отсутствует");
  
  const token = authHeader?.split(" ")[1];

  if (!token) {
    console.log("authMiddleware: токен не найден в заголовке");
    return res.status(403).json({ message: "доступ запрещен" });
  }

  console.log("authMiddleware: токен извлечен, длина:", token.length);

  try {
    const decoded = jwt.verify(token, secretKey);
    console.log("authMiddleware: токен валиден, username:", decoded.username);
    req.user = decoded;
    next();
  } catch (error) {
    console.error("authMiddleware: ошибка верификации токена:", error.message);
    return res.status(400).json({ message: "токен некорректный" });
  }
};

module.exports = authenticate;
