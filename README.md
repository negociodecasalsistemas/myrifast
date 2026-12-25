# Sistema de rifas

Site estático (sem build). Mesmo projeto Firebase: `sorteiorifa`.

## Colocar no ar (nesta ordem)
1. Firebase > Realtime Database > Regras: apague tudo, cole `database.rules.json` e **Publicar**.
2. Firebase > Authentication > Método de login: **Google** e **E-mail/senha** ativados.
3. Envie todos os arquivos (com a pasta `capas`) para o GitHub e faça o deploy na Vercel (Framework "Other").
4. Firebase > Authentication > Configurações > Domínios autorizados: adicione o domínio da Vercel (sem https://).
5. Abra `/gestor`, entre com excellentservices.excel@gmail.com.
6. Na Rifa do Batata, toque em **Abrir vendas** e confira o Pix e o WhatsApp antes de confirmar.

## Endereços
| Endereço | O que é |
|---|---|
| `/` | rifas abertas |
| `/batata`, `/perfume`, `/nome-da-rifa` | página da rifa |
| `/batata/organizador` | participantes, marcação manual e sorteio |
| `/gestor` | criar e editar rifas, liberar organizadores (só o gestor) |

## Dados
- A rifa do perfume continua em `numeros` e `pedidos` (nada se perde).
- As outras ficam em `dados/<link>/`, cada uma começando zerada.
- Organizadores: aba **Equipe** do painel gerencial (todas as rifas ou uma só).
