# Локальний стенд AstroDate через HTTPS

Потрібні Docker Compose, OpenSSL 3 та вільний порт 4443. З кореня репозиторію перейдіть у каталог конфігурації. Наступні команди створюють окрему теку поза репозиторієм для секретів і сертифіката.

```sh
cd deploy/coursework
STATE_DIR=$(mktemp -d)
mkdir -m 700 "$STATE_DIR/tls"
export ENV_FILE="$STATE_DIR/stand.env"
(umask 077
 openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj '/CN=localhost' \
   -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1' \
   -keyout "$STATE_DIR/tls/key.pem" -out "$STATE_DIR/tls/cert.pem"
 {
   echo "TLS_DIR=$STATE_DIR/tls"
   for key in DB_PASSWORD JWT_ACCESS_SECRET JWT_REFRESH_SECRET; do
     echo "$key=$(openssl rand -hex 32)"
   done
 } > "$ENV_FILE")
docker compose --env-file "$ENV_FILE" up -d --build
curl --cacert "$STATE_DIR/tls/cert.pem" https://localhost:4443/api/v1/health
```

Форма входу доступна за адресою https://localhost:4443/login. Для ручного перегляду використайте довірений локальний сертифікат або прийміть виняток для цього локального стенда. Збережіть шлях до ENV_FILE. При наступному запуску використовуйте той самий файл та сертифікат. Nginx приймає HTTPS і передає запити до вебклієнта, API і Socket.IO. PostgreSQL доступний у внутрішній мережі. Окремі томи зберігають базу й фото.

```sh
docker compose --env-file "$ENV_FILE" ps
docker compose --env-file "$ENV_FILE" logs --no-color --timestamps api > server.log
docker compose --env-file "$ENV_FILE" down
```

З кореня репозиторію команда `npm run test:e2e` створює окремий стенд із тестовою базою. Для перевірки форми входу на працюючому HTTPS-стенді виконайте `node tests/browser/check-browsers.mjs`. Потрібні встановлені Chrome та Edge і тестові Firefox та WebKit з Playwright. Шлях до альтернативної копії Edge можна передати через EDGE_BINARY. Скриншоти двох роздільних здатностей і JSON із результатами зберігаються в output/compatibility. Ця перевірка допускає локальний сертифікат. Довіру до сертифіката окремо перевіряє наведена команда curl.

Для перевірки входу, картки рекомендацій і відновлення історії задайте COMPAT_EMAIL та COMPAT_PASSWORD тестового облікового запису і COMPAT_MESSAGE з очікуваним текстом у його діалозі. У стрічці має бути принаймні одна доступна анкета.
