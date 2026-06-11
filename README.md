# Ateliê do Sabor — Chatbot (Protótipo)

Protótipo simples de chatbot para uma loja de doces, usando Node.js + Express + Socket.io.

Como rodar:

1. Copie o arquivo de exemplo e defina sua chave de API:

```bash
copy .env.example .env
```

Depois edite `.env` e coloque sua API key em `API_KEY`.

2. Instale dependências:

```bash
npm install
```

3. Inicie o servidor:

```bash
npm start
```

3. Abra no navegador: http://localhost:3000

Comandos suportados no chat:
- `cardápio` — mostra os produtos
- `adicionar <id> <quantidade>` — adiciona item ao carrinho (ex: `adicionar p1 2`)
- `carrinho` — mostra itens no carrinho
- `finalizar` — gera o pedido pronto no WhatsApp
- `ajuda` — mostra comandos

Próximos passos sugeridos:
- Salvar pedidos em banco de dados
- Integrar WhatsApp/Telegram para envio real de mensagens
- Adicionar validação e fluxos mais ricos
