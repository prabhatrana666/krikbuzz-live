# API smoke tests

Set `TOKEN` after signing up. Examples assume the server runs on port 4000.

```bash
curl http://localhost:4000/api/health
curl -X POST http://localhost:4000/api/auth/signup -H "Content-Type: application/json" -d '{"name":"Test Fan","email":"fan@example.com","password":"strongpass123"}'
curl "http://localhost:4000/api/matches"
curl "http://localhost:4000/api/matches/demo/balls?since=0"
curl -X POST http://localhost:4000/api/matches/demo/predictions -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"innings":1,"over":0,"bucket":"6-10"}'
curl http://localhost:4000/api/matches/demo/leaderboard
curl -X POST http://localhost:4000/api/matches/demo/chat -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"text":"What a shot!"}'
curl -X POST http://localhost:4000/api/matches/demo/ask -H "Content-Type: application/json" -d '{"question":"Who is the top scorer?"}'
```

WebSocket:
```js
const ws = new WebSocket('ws://localhost:4000/ws?matchId=demo&since=0');
ws.onmessage = e => console.log(JSON.parse(e.data));
```
