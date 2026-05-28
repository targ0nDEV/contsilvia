# Pagamentos Silvia

Sistema web desenvolvido para auxiliar uma vendedora autonoma no controle de vendas, pagamentos pendentes, valores recebidos e vencimentos atrasados.

## Problema atendido

A vendedora realizava o controle de pagamentos por caderno, mensagens e anotacoes soltas. Isso dificultava identificar clientes que ja pagaram, valores pendentes, atrasos e previsao de recebimentos.

## Funcionalidades

- Cadastro de nova venda com cliente, descricao, valor, vencimento e forma de pagamento.
- Controle de status: pago, pendente e atrasado.
- Resumo financeiro com total vendido, recebido, pendente e atrasado.
- Busca por cliente, produto ou forma de pagamento.
- Filtros por status.
- Marcacao de venda como paga ou reabertura do pagamento.
- Emissao de boleto demonstrativo no nome do comprador.
- Exclusao de registros.
- Exportacao dos dados em formato de texto/JSON.
- Salvamento automatico no navegador com `localStorage`.

## Observacao sobre boleto

O boleto emitido pelo sistema e demonstrativo, voltado para controle interno e apresentacao academica. Para emitir boletos bancarios reais seria necessario integrar o sistema a uma instituicao financeira ou API autorizada.

## Como usar

Abra o arquivo `index.html` em um navegador moderno. Nao e necessario instalar dependencias nem iniciar servidor.

## Arquivos do projeto

- `index.html`: estrutura da interface.
- `styles.css`: layout, cores e responsividade.
- `app.js`: regras de cadastro, filtros, calculos e armazenamento.
