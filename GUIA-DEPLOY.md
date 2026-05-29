# 🚀 Guia Completo — Colocar o CRM Online
### Passo a passo detalhado, sem precisar saber programação

---

## O QUE VOCÊ VAI FAZER (em linguagem simples)

- **Supabase** = é onde os dados do CRM vão ficar guardados na nuvem.  
  Pense nele como uma planilha do Google que fica na internet e que o CRM usa para salvar tudo.

- **GitHub** = é onde o código do CRM fica armazenado.  
  Pense nele como um Google Drive só para arquivos de programação.

- **Vercel** = é quem coloca o CRM no ar de verdade e gera o link público.  
  Pense nele como o serviço de hospedagem do site.

O fluxo é: **Supabase guarda os dados → GitHub guarda o código → Vercel publica o site**

---
---

# PARTE 1 — SUPABASE (o banco de dados)

## 1.1 — Criar o projeto no Supabase

1. Abra **supabase.com** no navegador e faça login com sua conta
2. Você vai ver um painel com um botão verde escrito **"New project"** — clique nele
3. Vai aparecer um formulário. Preencha assim:
   - **Name:** `cs-crm` (pode ser qualquer nome)
   - **Database Password:** crie uma senha forte (anote em algum lugar seguro)
   - **Region:** selecione **South America (São Paulo)**
4. Clique no botão **"Create new project"**
5. ⏳ Aguarde de 1 a 2 minutos. Vai aparecer uma tela com uma animação de carregamento — é normal, espere terminar.

---

## 1.2 — Criar a tabela (onde os dados do CRM ficam guardados)

Agora você vai criar o "arquivo" dentro do Supabase onde o CRM vai salvar as informações.  
Isso é feito com um **SQL** — que é basicamente um comando de texto para criar coisas no banco de dados. Você não precisa entender ele, só copiar e colar.

1. No menu do lado esquerdo da tela, procure um ícone que parece **"<>"** ou clique em **"SQL Editor"**
2. Vai abrir uma área de texto escura (como um bloco de notas)
3. **Apague qualquer texto que já esteja lá**
4. **Copie e cole exatamente o texto abaixo:**

```
create table crm_storage (
  key   text primary key,
  value text
);

alter table crm_storage enable row level security;

create policy "allow_all" on crm_storage
  for all using (true) with check (true);
```

5. Clique no botão **"Run"** (fica no canto inferior direito, ou pode ser um botão verde com ▶️)
6. Embaixo da tela vai aparecer uma mensagem **"Success. No rows returned"**  
   ✅ Isso significa que deu certo! A tabela foi criada.

---

## 1.3 — Pegar as "chaves" do Supabase

As **chaves** são como senhas que o CRM usa para se conectar ao banco de dados.  
São dois textos que você vai copiar do Supabase e colar no Vercel mais tarde.

1. No menu do lado esquerdo, clique em **"Settings"** (ícone de engrenagem ⚙️, fica no final do menu)
2. Dentro de Settings, clique em **"API"**
3. Você vai ver uma tela com alguns campos. Procure:

   **Campo 1 — URL do projeto:**
   - Procure o título **"Project URL"**
   - Abaixo tem um texto começando com `https://` seguido de letras e números
   - Clique no ícone de copiar (dois quadradinhos) ao lado desse texto
   - 📌 Cole em um bloco de notas por enquanto. Exemplo de como parece:  
     `https://abcdefghij.supabase.co`

   **Campo 2 — Chave anon:**
   - Procure o título **"Project API keys"**
   - Vai ter duas chaves. Você quer a que está na linha **"anon"** e **"public"**
   - Clique no ícone de copiar ao lado dessa chave
   - 📌 Cole também no bloco de notas. É um texto bem longo, tipo:  
     `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsIn...`

✅ **Pronto! O Supabase está configurado.** Guarde bem esses dois textos.

---
---

# PARTE 2 — GITHUB (guardar o código)

## 2.1 — Criar o repositório

1. Abra **github.com** e faça login
2. No canto superior direito tem um **"+"** — clique nele
3. Clique em **"New repository"**
4. Preencha:
   - **Repository name:** `cs-crm`
   - Deixe marcado **"Public"**
   - **Não** marque nenhuma outra opção
5. Clique no botão verde **"Create repository"**
6. Vai abrir uma página com instruções em inglês — **ignore o texto**, procure o link que diz **"uploading an existing file"** e clique nele

---

## 2.2 — Fazer upload dos arquivos

1. Vai aparecer uma área grande com o texto **"Drag files here to add them to your repository"**
2. Abra a pasta **`cs-crm-projeto`** que você baixou e descompactou
3. **Selecione todos os arquivos e a pasta `src`** dentro dela:
   - `index.html`
   - `package.json`
   - `vite.config.js`
   - `.gitignore`
   - `.env.example`
   - `GUIA-DEPLOY.md`
   - A pasta `src` (arraste a pasta inteira)
4. **Arraste tudo** para a área do GitHub no navegador
5. Aguarde o upload terminar (vai aparecer os nomes dos arquivos na lista)
6. Role a página para baixo
7. Clique no botão verde **"Commit changes"**

✅ **Pronto! O código está no GitHub.**

---
---

# PARTE 3 — VERCEL (publicar o site)

## 3.1 — Conectar o GitHub ao Vercel

1. Abra **vercel.com** e faça login — **use a opção "Continue with GitHub"** para facilitar
2. Na página inicial do Vercel clique em **"Add New..."** e depois **"Project"**
3. Vai aparecer uma lista de repositórios do seu GitHub
4. Procure o `cs-crm` na lista e clique em **"Import"** ao lado dele

---

## 3.2 — Configurar as chaves antes de publicar

⚠️ **Esta etapa é importante — não pule!**

Antes de clicar em Deploy, você precisa informar ao Vercel as duas chaves que copiou do Supabase. É assim que o CRM vai saber onde ficam os dados.

1. Na tela de configuração do projeto no Vercel, procure a seção **"Environment Variables"**  
   (fica no meio da página, pode precisar rolar um pouco)
2. Você vai adicionar **duas variáveis**. Para cada uma:
   - Clique em um campo de texto que diz **"Name"** (ou "Key") e digite o nome
   - Clique no campo **"Value"** (ou "Value") e cole o valor correspondente
   - Clique em **"Add"** para confirmar cada uma

   **Primeira variável:**
   - Name: `VITE_SUPABASE_URL`
   - Value: cole aqui o texto `https://...` que você copiou do Supabase (o Project URL)

   **Segunda variável:**
   - Name: `VITE_SUPABASE_ANON_KEY`
   - Value: cole aqui a chave longa que começa com `eyJ...`

3. Confira se as duas apareceram na lista

---

## 3.3 — Publicar!

1. Clique no botão **"Deploy"** (botão escuro ou azul no final da página)
2. ⏳ Aguarde de 1 a 2 minutos. Vai aparecer uma animação de foguete 🚀
3. Quando terminar, vai aparecer uma tela de **parabéns** com o link do seu site!
4. O link vai ser algo como: `https://cs-crm-abc123.vercel.app`
5. Clique em **"Visit"** para abrir o CRM

---
---

# ✅ PRONTO! O CRM ESTÁ NO AR

- **Compartilhe o link** com todo o time
- Todo mundo que acessar o link vai ver **os mesmos dados em tempo real**
- Não precisa instalar nada no computador de ninguém

---

## 🔄 COMO ATUALIZAR O CRM NO FUTURO

Se eu fizer melhorias no CRM e te mandar arquivos novos:
1. Vá no GitHub → no repositório `cs-crm`
2. Clique no arquivo que mudou
3. Clique no ícone de lápis ✏️ para editar
4. Cole o conteúdo novo
5. Clique em **"Commit changes"**
6. O Vercel atualiza automaticamente em ~30 segundos!

---

## ❓ PROBLEMAS COMUNS

**"Tela em branco ao abrir o link"**  
→ As chaves do Supabase foram digitadas erradas. Vá no Vercel → seu projeto → Settings → Environment Variables → confira se as duas estão lá e corretas.

**"Erro ao salvar dados"**  
→ O SQL do Passo 1.2 não foi executado corretamente. Volte ao Supabase → SQL Editor → rode o código novamente.

**"Não encontro o repositório no Vercel"**  
→ Certifique-se de ter entrado no Vercel com a mesma conta do GitHub.

---

## 📞 Me chame se travar!

Me diga em qual passo você está e o que aparece na tela — eu resolvo!
