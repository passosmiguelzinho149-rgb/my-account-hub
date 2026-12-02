# Configuração de confirmação de transferências Pix Asaas

A integração de envio Pix usa a chave já configurada em `ASAAS_API_KEY` e exige também uma senha exclusiva de autorização no servidor.

## Segredo obrigatório

Cadastre no ambiente de hospedagem, como variável secreta:

- Nome: `PIX_TRANSFER_CONFIRMATION_PASSWORD`
- Valor: uma senha aleatória com pelo menos 20 caracteres (recomendado: 32 ou mais).

Não coloque essa senha no código, no repositório, em arquivos `.env` versionados, nem a envie pelo chat. Não reutilize o PIN local do aplicativo.

Depois de cadastrar o segredo, faça um novo deploy/reinício para que o servidor carregue a variável. Se ela não estiver configurada, o envio falha fechado e nenhuma transferência é solicitada.

## Proteções e limites

- A senha é verificada no servidor antes de chamar `POST /v3/transfers`.
- O navegador nunca recebe `ASAAS_API_KEY` nem o valor configurado para `PIX_TRANSFER_CONFIRMATION_PASSWORD`.
- Cinco tentativas incorretas bloqueiam temporariamente as confirmações por 15 minutos no processo do servidor.
- Esse bloqueio em memória é local à instância e pode ser reiniciado em deploys ou reinícios. Para ambientes com múltiplas instâncias/serverless, configure também rate limiting persistente no gateway/hosting antes de disponibilizar transferências publicamente.
- O login/PIN local do aplicativo não autentica uma identidade no servidor. A senha de confirmação é, portanto, a credencial que autoriza a operação; mantenha-a privada e forte.

## Como funciona o envio

A pessoa confere a chave e o valor na tela, informa a senha secreta e confirma. O servidor valida a senha e solicita a transferência ao Asaas. A resposta é registrada como concluída somente se o Asaas retornar status `DONE`; nos demais casos fica como em análise ou agendada. A criação da transferência, por si só, não garante que o banco já a concluiu: acompanhe o status final no Asaas/webhooks.

O saldo local e os dados existentes da conta não são alterados pela integração.
