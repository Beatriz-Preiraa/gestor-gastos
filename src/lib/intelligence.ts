export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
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
  balance: number;
  essentialTotal: number;
  nonEssentialTotal: number;
  suggestedSavings: number;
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
  const balance = totalIncome - totalExpense;

  const essentialTotal = expenses
    .filter((t) => t.is_essential)
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const nonEssentialTotal = expenses
    .filter((t) => !t.is_essential)
    .reduce((acc, t) => acc + Number(t.amount), 0);

  // Agrupamento por categoria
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

  // Sugestão ideal de economia (20% da renda ou saldo livre se menor)
  const ideal20Percent = totalIncome * 0.2;
  const suggestedSavings =
    totalIncome > 0 ? Math.max(0, Math.min(ideal20Percent, balance)) : 0;

  // Quanto pode gastar por dia sem comprometer a reserva sugerida
  const availableToSpend = Math.max(0, balance - suggestedSavings);
  const dailySpendingLimit =
    remainingDays > 0 ? availableToSpend / remainingDays : 0;

  // Motor de Regras para Pontos de Atenção
  const alerts: InsightAlert[] = [];

  if (totalIncome === 0 && totalExpense === 0) {
    alerts.push({
      type: 'info',
      title: 'Comece lançando sua renda e gastos',
      description:
        'Adicione seu salário ou entradas primeiro para calcularmos automaticamente quanto você pode gastar por dia e quanto deve guardar.',
    });
  } else {
    // 1. Alerta de Saldo Negativo ou Crítico
    if (balance < 0) {
      alerts.push({
        type: 'danger',
        title: 'Atenção: Gastos maiores que a renda',
        description: `Você gastou R$ ${Math.abs(balance).toFixed(2)} a mais do que entrou este mês. Evite novos gastos não essenciais imediatamente.`,
      });
    } else if (totalIncome > 0 && balance < totalIncome * 0.1) {
      alerts.push({
        type: 'warning',
        title: 'Margem de segurança muito baixa',
        description:
          'Resta menos de 10% da sua renda livre. Segure compras por impulso até o próximo recebimento.',
      });
    }

    // 2. Alerta de Gastos Não Essenciais (Regra dos 30%)
    if (totalIncome > 0 && nonEssentialTotal > totalIncome * 0.3) {
      const pct = ((nonEssentialTotal / totalIncome) * 100).toFixed(0);
      alerts.push({
        type: 'warning',
        title: `Supérfluos consumindo ${pct}% da renda`,
        description: `O ideal é manter gastos não essenciais em até 30% (R$ ${(totalIncome * 0.3).toFixed(2)}). Você já gastou R$ ${nonEssentialTotal.toFixed(2)} nessa área.`,
      });
    }

    // 3. Alerta de Concentração em uma única Categoria
    if (topCategory && totalIncome > 0 && topCategory.amount > totalIncome * 0.35) {
      const incomePct = ((topCategory.amount / totalIncome) * 100).toFixed(0);
      alerts.push({
        type: 'warning',
        title: `Ponto de atenção em "${topCategory.name}"`,
        description: `Essa categoria sozinha representa ${incomePct}% de tudo o que você ganha (R$ ${topCategory.amount.toFixed(2)}). Vale revisar se há como reduzir.`,
      });
    }

    // 4. Feedback Positivo se estiver dentro da meta
    if (totalIncome > 0 && balance >= ideal20Percent && alerts.length === 0) {
      alerts.push({
        type: 'success',
        title: 'Saúde financeira excelente!',
        description: `Você está mantendo seus gastos sob controle e tem margem para guardar os 20% recomendados (R$ ${ideal20Percent.toFixed(2)}) este mês.`,
      });
    }
  }

  return {
    totalIncome,
    totalExpense,
    balance,
    essentialTotal,
    nonEssentialTotal,
    suggestedSavings,
    dailySpendingLimit,
    remainingDays,
    topCategory,
    categoryBreakdown,
    alerts,
  };
}