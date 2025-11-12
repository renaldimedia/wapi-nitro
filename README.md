### WA API UNOFFICIAL

- using baileys + Nitro (nitro.build) + Typescript + Prisma + SQLite + Websocket

- simple demo in routes > index.ts (access it after npm run dev > to browser http://localhost:3000/)

- QR can be generated via Websocket > endpoint http://localhost:3000/_ws

- QR can be generated via Rest Api > endpoint GET http://localhost:3000/api/qr?session_id=<ID of session>

  - For generate QR via REST, you maybe need to hit this endpoint at least twice

  - for first time, the response will be like this :

  ```
    {
        "connected": false,
        "qr": null,
        "message": "QR belum tersedia",
        "retry_sec": 15
    }
  ```

  - for second time(if QR is ready), the response will be like this :

  ```
    {
        "connected": false,
        "qr": "data:image/png;base64,iVB...."
    }
  ```

- Send message with REST API using endpoint /api/send

    ```
        POST /api/send HTTP/1.1
        Host: localhost:3000
        Content-Type: application/json
        Content-Length: 85
        {
            "from": "new",
            "to": "628969612222",
            "message": "test postman 2"
        }
    ```