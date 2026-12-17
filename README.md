<div align="center">

<img src="icon-512.png" width="96" alt="Ícone do Organizador do cartão">

# Organizador do cartão

**Divida a fatura do cartão entre a família no estilo Tinder: uma compra por vez, deslize e pronto.**

[![Abrir o app](https://img.shields.io/badge/abrir_o_app-002db5?style=for-the-badge&logo=googlechrome&logoColor=white)](https://mariahlins.github.io/organizador-cartao/)

![HTML](https://img.shields.io/badge/HTML_+_JS_puro-sem_dependências-002db5?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-instalável_e_offline-002db5?style=flat-square)
![Privacidade](https://img.shields.io/badge/sync-criptografado_de_ponta_a_ponta-2f855a?style=flat-square)

</div>

---

Todo mês o cartão é usado por mim e emprestado pra mãe, pra irmã, pro pai… e no fim ninguém lembra direito o que foi de quem. Este app lê o extrato, mostra **uma compra por vez** e você diz de quem é. No final, cada pessoa tem o total certinho, com a lista de compras pronta pra mandar no WhatsApp.

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/classificar.png" width="250" alt="Tela de classificar"><br><sub><b>Classificar</b>: uma compra por vez</sub></td>
    <td align="center"><img src="docs/resumo.png" width="250" alt="Tela de resumo"><br><sub><b>Resumo</b>: total de cada pessoa</sub></td>
    <td align="center"><img src="docs/cobrar.png" width="250" alt="Tela de cobranças"><br><sub><b>Cobrar</b>: mensagem por pessoa</sub></td>
  </tr>
</table>
<sub>Prints com dados fictícios.</sub>
</div>

## ✨ O que ele faz

| | |
|---|---|
| 📥 **Importa o extrato** | CSV (Nubank, Inter, C6…), OFX ou texto colado da fatura. Ignora sozinho pagamentos, totais e compras repetidas. |
| 🃏 **Deck estilo Tinder** | Arraste → para a pessoa sugerida, ← para **inconclusivo**, ou toque no botão da pessoa. |
| 🧠 **Aprende com você** | Se a farmácia X foi da mãe no mês passado, ele já sugere a mãe. |
| 👥 **Quantas pessoas quiser** | Adicione, renomeie e reordene. A ★ marca você, e seus gastos não entram em cobrança. |
| ✎ **Divisão personalizada** | Espetinho de R$ 100? Você 40, mãe 25, pai 35. Ou divisão igual com um toque. |
| 💸 **Adiantamentos** | A pessoa já te pagou parte de uma compra? Registre e ela some do que ela deve. |
| ✅ **Controle de pagamento** | Registre pagamentos parciais ou "quitou tudo". Cada pessoa mostra quanto ainda falta. |
| 🗂️ **Histórico de faturas** | Feche o mês, comece outro. Veja **quem ainda deve somando todas as faturas**. |
| 📨 **Cobranças individuais** | Aba **Cobrar** com uma mensagem por pessoa, editável antes de enviar e marcada como "enviada". Recados automáticos: fixo (todo mês), do mês (ex.: "vou receber em dinheiro") e só para uma pessoa (ex.: "vou gerar um boleto"). |
| 💬 **Cobrança com Pix** | Um toque abre o WhatsApp da pessoa com a lista de compras e o **Pix copia e cola** com o valor exato. Também gera o **QR code**. |
| 🔁 **Parcelas automáticas** | Disse que a "Magazine 3/10" era da irmã? A 4/10 do mês seguinte já entra atribuída a ela. |
| 🏷️ **Categorias automáticas** | Mercado, delivery, transporte, saúde, assinaturas… reconhecidas pelo nome da loja (e você pode corrigir). |
| 📈 **Gráficos** | Gastos por mês e por pessoa, e por categoria, filtrando por fatura e por pessoa. |
| 🔍 **Busca** | Encontre "aquela compra da Renner" em todas as faturas. |
| 📅 **Vencimento** | Aviso de quantos dias faltam e quanto falta receber, além de um lembrete mensal para o calendário (.ics). |
| 📷 **Ler foto ou print** | Tire foto da fatura e o texto é lido no próprio aparelho (OCR). Você confere antes de adicionar. |
| ☁️ **Sincronização opcional** | Celular e computador com os mesmos dados, em tempo real. Login com Google e **criptografia de ponta a ponta** com senha sua. |
| 🧾 **Fatura parcial** | Com a fatura ainda aberta, importa e cobra o que já tem. Quando fechar, importa o arquivo completo: compras repetidas são reconhecidas (mesmo escritas diferente) e a mensagem separa o que já foi enviado do que é novo. |
| 🌓 **Tema claro e escuro** | Automático (segue o aparelho) ou escolhido no botão do topo. |
| 📱 **App no celular** | Instala na tela inicial, abre em tela cheia e funciona sem internet. |

## 🚀 Como usar

1. **Importar**: envie o arquivo do extrato, tire uma foto/print da fatura ou cole o texto. Se for PDF, abra, selecione tudo e cole.
2. **Classificar**: passe as compras uma a uma. Ficou na dúvida? Mande para *inconclusivo* e resolva depois.
3. **Resumo**: confira os totais, ajuste o que precisar (✎) e vá na aba **💬 Cobrar**: cada pessoa tem a mensagem pronta para conferir e enviar.
   - Antes, cadastre sua chave Pix e o dia de vencimento em **Ajustes → Pix e vencimento**, e o WhatsApp de cada pessoa.
4. **Fechar fatura**: no fim do mês, use *Fechar fatura e arquivar*. Pagamentos atrasados continuam no **Histórico**.

### Atalhos (no computador)

| Tecla | Ação |
|:---:|---|
| `1`–`9` | atribuir à pessoa |
| `Enter` / `→` | aceitar a sugestão |
| `I` / `←` | inconclusivo |
| `D` | dividir / personalizar |
| `Z` | desfazer |

## 📱 Instalar no celular

- **Android (Chrome):** abra o app → menu ⋮ → **Adicionar à tela inicial**
- **iPhone (Safari):** abra o app → Compartilhar → **Adicionar à Tela de Início**

## 🔒 Privacidade e segurança

Por padrão não tem login e nada sai do aparelho: tudo fica no navegador (`localStorage`). A leitura de foto também roda no próprio aparelho, que só baixa o leitor (Tesseract.js) na primeira vez.

### Sincronização (opcional)

Em **Ajustes → Sincronizar entre aparelhos** você entra com o Google e cria uma **senha de criptografia**.

```
seus dados ─► gzip ─► AES-GCM 256 ─► Firestore
                         ▲
   senha ─► PBKDF2-SHA256 (600 mil iterações, sal aleatório)
```

- A senha **nunca sai do aparelho**. A nuvem só recebe sal, IV e texto cifrado. Nem o Google nem quem administra o banco consegue ler seus gastos.
- O texto cifrado fica amarrado à sua conta (o `uid` entra como dado autenticado do AES-GCM).
- As [regras do Firestore](firestore.rules) deixam cada conta ler e escrever **só** em `users/{seu uid}`, aceitam apenas os campos esperados e limitam o tamanho. Todo o resto é negado.
- As mudanças chegam aos outros aparelhos em tempo real. Se dois aparelhos mudarem offline ao mesmo tempo, o app pergunta qual versão manter e guarda a outra como cópia.

> [!WARNING]
> **Se você esquecer a senha de criptografia, os dados da nuvem não podem ser recuperados.** Os dados que já estão em cada aparelho continuam lá.
> Em **Esqueceu a senha?** dá para recomeçar com uma senha nova usando os dados do aparelho. Se outro aparelho ainda estiver desbloqueado, use **Trocar senha** nele e nada se perde.

> [!NOTE]
> **Sobre o repositório ser público:** o arquivo [`firebase-config.js`](firebase-config.js) não é segredo, porque todo app web do Firebase expõe esses valores no navegador. A proteção vem das regras de acesso e da criptografia, não de esconder a configuração.

Sem sincronizar, use **Histórico → Baixar backup (.json)** de vez em quando: limpar os dados do navegador apaga tudo.

## 🛠️ Rodando localmente

É um único `index.html`, sem build e sem dependências. Basta abrir o arquivo no navegador.

Para testar a instalação como app e o modo offline, sirva por HTTP:

```bash
npx serve .
# ou
python -m http.server
```

```
├── index.html            # o app inteiro (HTML + CSS + JS)
├── sw.js                 # service worker (offline)
├── sync.js               # login Google + sincronização Firestore
├── cripto.js             # criptografia (PBKDF2 + AES-GCM)
├── firebase-config.js    # configuração pública do Firebase
├── firestore.rules       # regras de acesso do banco
├── vendor/qrcode.js      # gerador de QR code (qrcode-generator, MIT)
├── manifest.webmanifest  # dados do app instalável
├── icon-*.png            # ícones
└── docs/                 # prints do README
```
