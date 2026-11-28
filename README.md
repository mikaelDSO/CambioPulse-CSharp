# CambioPulse-CSharp 💱⚙️

<div align="center">

![dotnet](https://img.shields.io/badge/.NET-11.0-purple)
![csharp](https://img.shields.io/badge/language-C%23-512BD4)
![frontend](https://img.shields.io/badge/frontend-HTML%20%2B%20CSS%20%2B%20JS-f59e0b)
![licenca](https://img.shields.io/badge/licen%C3%A7a-MIT-green)
![status](https://img.shields.io/badge/status-active-orange)

</div>

---

Aplicação web desenvolvida com **C# (.NET)** no backend e **HTML + CSS + JavaScript** no frontend para monitoramento cambial, conversão de moedas e histórico de sessão integrando com a **AwesomeAPI**.

---

## 🏗️ Arquitetura do Sistema

```text
[ Painel Web (HTML + CSS + JS) ] ──► [ API REST em C# (.NET) ] ──► [ AwesomeAPI ]
                                               │
                                               ▼
                                     [ Cache em Memória (60s) ]
```

---

## 📂 Estrutura de Pastas

```text
CambioPulse-CSharp/
├── backend/
│   ├── CambioPulse.csproj     # Configuração do projeto .NET
│   └── Program.cs             # Endpoints REST (/api/health, /api/quote, /api/convert) e cache
├── frontend/
│   ├── app.js                 # Requisições via fetch(), cards rápidos, cópia e histórico
│   ├── index.html             # Estrutura do dashboard e conversor
│   └── styles.css             # Estilização responsiva estilo painel financeiro
├── .gitignore
├── LICENSE
└── README.md
```

---

## 🚀 Como Executar

1. **Iniciar o backend em C#:**
   ```bash
   cd backend
   dotnet run
   ```
   A API ficará disponível em `http://localhost:5055`.

2. **Abrir o frontend:**
   Abra o arquivo `frontend/index.html` no navegador, clique nos cards rápidos ou informe o par e a quantidade para converter e registrar no histórico da sessão.

---

## 📄 Licença

Este projeto está distribuído sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
