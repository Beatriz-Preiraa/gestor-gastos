export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense' | 'investment';
  category: string;
  is_essential: boolean;
  date: string;
}

export interface InsightAlert {
  type: 'danger' | 'warning' | 'success' | 'info';
  title: string;
  description: string;
}

export interface FinancialAnalysis {
  totalIncome: number;
  totalExpense: number;
  totalInvested: number;
  freeBalance: number;
  essentialTotal: number;
  nonEssentialTotal: number;
  suggestedSavingsGoal: number;
  remainingToSave: number;
  dailySpendingLimit: number;
  remainingDays: number;
  topCategory: { name: string; amount: number; percentage: number } | null;
  categoryBreakdown: { name: string; amount: number; percentage: number }[];
  alerts: InsightAlert[];
}

export function analyzeFinances(
  transactions: Transaction[],
  selectedMonth: string // formato YYYY-MM
): FinancialAnalysis {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const expenses = transactions.filter((t) => t.type === 'expense');
  const totalExpense = expenses.reduce((acc, t) => acc + Number(t.amount), 0);

  const totalInvested = transactions
    .filter((t) => t.type === 'investment')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  // Saldo que realmente sobra livre na conta corrente movimentada
  const freeBalance = totalIncome - totalExpense - totalInvested;

  const essentialTotal = expenses
    .filter((t) => t.is_essential)
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const nonEssentialTotal = expenses
    .filter((t) => !t.is_essential)
    .reduce((acc, t) => acc + Number(t.amount), 0);

  // Agrupamento por categoria (apenas despesas reais)
  const catMap: Record<string, number> = {};
  expenses.forEach((t) => {
    catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount);
  });

  const categoryBreakdown = Object.entries(catMap)
    .map(([name, amount]) => ({
      name,
      amount,
      percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const topCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;

  // Cálculo de dias restantes no mês selecionado
  const now = new Date();
  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const daysInMonth = new Date(year, month, 0).getDate();

  const isCurrentMonth =
    now.getFullYear() === year && now.getMonth() + 1 === month;
  const remainingDays = isCurrentMonth
    ? Math.max(1, daysInMonth - now.getDate() + 1)
    : daysInMonth;

  // Meta ideal de economia (20% da renda) e quanto ainda falta guardar
  const suggestedSavingsGoal = totalIncome * 0.2;
  const remainingToSave = Math.max(0, suggestedSavingsGoal - totalInvested);

  // Quanto pode gastar por dia sem mexer no dinheiro que ainda falta guardar
  const safeToSpend = Math.max(0, freeBalance - remainingToSave);
  const dailySpendingLimit =
    remainingDays > 0 ? safeToSpend / remainingDays : 0;

  // Motor de Regras para Pontos de Atenção
  const alerts: InsightAlert[] = [];

  if (totalIncome === 0 && totalExpense === 0 && totalInvested === 0) {
    alerts.push({
      type: 'info',
      title: 'Comece lançando sua renda e movimentações',
      description:
        'Adicione seu salário primeiro para calcularmos quanto guardar na caixinha e o seu teto diário de gastos.',
    });
  } else {
    // 1. Alerta de Saldo Livre Negativo ou Crítico
    if (freeBalance < 0) {
      alerts.push({
        type: 'danger',
        title: 'Atenção: Saídas e reservas maiores que a entrada',
        description: `Sua conta está R$ ${Math.abs(freeBalance).toFixed(2)} acima do valor que entrou este mês. Evite novos gastos ou resgate apenas o necessário da caixinha se precisar cobrir a conta.`,
      });
    } else if (totalIncome > 0 && freeBalance < totalIncome * 0.1) {
      alerts.push({
        type: 'warning',
        title: 'Saldo livre na conta corrente está baixo',
        description:
          'Resta menos de 10% da sua renda livre para o dia a dia. Segure compras por impulso até o próximo recebimento.',
      });
    }

    // 2. Feedback sobre a Meta de Caixinha / Economia
    if (totalIncome > 0 && totalInvested >= suggestedSavingsGoal) {
      alerts.push({
        type: 'success',
        title: 'Meta de economia do mês atingida!',
        description: `Parabéns! Você já guardou R$ ${totalInvested.toFixed(2)} (meta recomendada de R$ ${suggestedSavingsGoal.toFixed(2)}). O saldo livre restante pode ser gerenciado com tranquilidade.`,
      });
    } else if (totalIncome > 0 && totalInvested > 0 && remainingToSave > 0) {
      alerts.push({
        type: 'info',
        title: 'Progresso da sua caixinha',
        description: `Você já guardou R$ ${totalInvested.toFixed(2)} este mês. Faltam R$ ${remainingToSave.toFixed(2)} para bater os 20% recomendados.`,
      });
    }

    // 3. Alerta de Gastos Não Essenciais (Regra dos 30%)
    if (totalIncome > 0 && nonEssentialTotal > totalIncome * 0.3) {
      const pct = ((nonEssentialTotal / totalIncome) * 100).toFixed(0);
      alerts.push({
        type: 'warning',
        title: `Supérfluos consumindo ${pct}% da renda`,
        description: `O ideal é manter gastos não essenciais em até 30% (R$ ${(totalIncome * 0.3).toFixed(2)}). Você já gastou R$ ${nonEssentialTotal.toFixed(2)} nessa área.`,
      });
    }

    // 4. Alerta de Concentração em uma única Categoria
    if (topCategory && totalIncome > 0 && topCategory.amount > totalIncome * 0.35) {
      const incomePct = ((topCategory.amount / totalIncome) * 100).toFixed(0);
      alerts.push({
        type: 'warning',
        title: `Ponto de atenção em "${topCategory.name}"`,
        description: `Essa categoria sozinha representa ${incomePct}% de tudo o que você ganha (R$ ${topCategory.amount.toFixed(2)}). Vale revisar se há como reduzir.`,
      });
    }

    // 5. Feedback Positivo Geral (caso ainda não tenha investido mas esteja no azul)
    if (totalIncome > 0 && totalInvested === 0 && freeBalance >= suggestedSavingsGoal && alerts.length === 0) {
      alerts.push({
        type: 'success',
        title: 'Saúde financeira excelente!',
        description: `Seus gastos estão sob controle e você já tem saldo livre para transferir os R$ ${suggestedSavingsGoal.toFixed(2)} recomendados para a sua caixinha.`,
      });
    }
  }

  return {
    totalIncome,
    totalExpense,
    totalInvested,
    freeBalance,
    essentialTotal,
    nonEssentialTotal,
    suggestedSavingsGoal,
    remainingToSave,
    dailySpendingLimit,
    remainingDays,
    topCategory,
    categoryBreakdown,
    alerts,
  };
}