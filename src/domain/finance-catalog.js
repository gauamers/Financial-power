export const EXPENSE_CATEGORIES = Object.freeze([
["housing","Moradia"],["rent","Aluguel"],["condominium","Condomínio"],["property-tax","Impostos imobiliários"],["home-maintenance","Manutenção da casa"],
["electricity","Energia eléctrica"],["water","Água"],["gas","Gás doméstico"],["internet","Internet"],["mobile","Telefone e telemóvel"],
["groceries","Supermercado e mercearia"],["fresh-food","Alimentos frescos"],["meals-out","Refeições fora de casa"],["snacks","Lanches e pequenos consumos"],["food-delivery","Entrega de comida"],
["transport-public","Transporte público"],["fuel","Combustível"],["ride-hailing","Aplicações de transporte"],["vehicle-maintenance","Manutenção de veículo"],["vehicle-insurance","Seguro de veículo"],
["healthcare","Saúde e consultas"],["medication","Medicamentos"],["dental","Cuidados dentários"],["vision","Óculos e visão"],["personal-care","Higiene e cuidados pessoais"],
["clothing","Vestuário"],["footwear","Calçados"],["accessories","Acessórios"],["laundry","Lavandaria"],["beauty","Beleza e estética"],
["education","Educação e cursos"],["school-materials","Material escolar"],["books","Livros e leitura"],["software","Software e ferramentas digitais"],["professional-development","Desenvolvimento profissional"],
["entertainment","Entretenimento"],["streaming","Streaming e assinaturas digitais"],["games","Jogos"],["culture","Cultura e eventos"],["hobbies","Passatempos"],
["travel","Viagens"],["accommodation","Hospedagem"],["travel-food","Alimentação em viagem"],["travel-transport","Transporte em viagem"],["documents","Documentos e taxas"],
["pets","Animais de estimação"],["children","Crianças e educação infantil"],["family-support","Apoio familiar"],["gifts","Presentes"],["donations","Doações"],
["bank-fees","Tarifas bancárias"],["interest","Juros e encargos financeiros"],["debt-payment","Pagamento de dívidas"],["insurance","Seguros"],["taxes","Impostos e contribuições"],
["furniture","Móveis e decoração"],["appliances","Electrodomésticos"],["household-supplies","Produtos domésticos"],["subscriptions","Assinaturas e serviços"],["other","Outra categoria"]
]);
export const INCOME_CATEGORIES = Object.freeze([
["salary","Salário"],["overtime","Horas extras"],["commission","Comissões"],["bonus","Bónus e gratificações"],["freelance","Trabalho autónomo"],["business","Actividade comercial"],["services","Serviços pontuais"],["rental","Aluguer recebido"],["investment","Rendimentos de investimentos"],["benefit","Benefícios e apoios"],["pension","Pensão"],["refund","Reembolso"],["sale","Venda de bens"],["gift","Presente em dinheiro"],["other","Outro rendimento"]
]);
export const PAYMENT_METHODS = Object.freeze([
["cash","Dinheiro"],["debit","Cartão de débito"],["credit","Cartão de crédito"],["pix","PIX"],["bank-transfer","Transferência bancária"],["boleto","Boleto"],["automatic-debit","Débito automático"],["wallet","Carteira digital"],["other","Outro"]
]);
export const EMPLOYMENT_TYPES = Object.freeze([
["clt","CLT"],["public","Serviço público"],["internship","Estágio"],["apprentice","Jovem aprendiz"],["temporary","Contrato temporário"],["freelance","Freelancer / autónomo"],["self-employed","Trabalhador por conta própria"],["informal","Trabalho informal"],["unemployed","Desempregado"],["student","Estudante"],["retired","Reformado / aposentado"],["other","Outra situação"]
]);
export const DISCIPLINE_MODES = Object.freeze([
["flexible","Flexível"],["balanced","Equilibrado"],["strict","Rigoroso"],["austerity","Austeridade"],["emergency","Contenção de emergência"]
]);

export const TRANSACTION_CATEGORIES = Object.freeze([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES.filter(([id]) => id !== "other"), ["other-income","Outro rendimento"]]);
