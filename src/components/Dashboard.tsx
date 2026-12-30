import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { analyzeFinances, type Transaction } from '../lib/intelligence';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Info,
  Plus,
  Trash2,
  LogOut,
  Calendar,
  Sparkles,
  Loader2,
  Sun,
  Moon,
  Activity,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const CATEGORIES = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Lazer & Delivery',
  'Saúde',
  'Contas Fixas',
  'Compras',
  'Outros',
];

const INITIAL_VISIBLE_TRANSACTIONS = 5;

const formatCurrency = (val: number) =>
  val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function Dashboard({ userEmail }: { userEmail?: string }) {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Estado para controlar "Mostrar mais / Mostrar menos"
  const [showAllTransactions, setShowAllTransactions] = useState(false);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'income' | 'expense' | 'investment'>('expense');
  const [category, setCategory] = useState('Alimentação');
  const [isEssential, setIsEssential] = useState(true);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const fetchTransactions = async () => {
    setLoading(true);
    const [year, month] = selectedMonth.split('-').map(Number);
    const startDate = `${selectedMonth}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${selectedMonth}-${String(lastDay).padStart(2, '0')}`;

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTransactions(data as Transaction[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    setShowAllTransactions(false); // Recolhe novamente ao trocar de mês
    fetchTransactions();
  }, [selectedMonth]);

  const analysis = useMemo(
    () => analyzeFinances(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  // Lista fatiada conforme o estado de expansão
  const visibleTransactions = showAllTransactions
    ? transactions
    : transactions.slice(0, INITIAL_VISIBLE_TRANSACTIONS);

  const hasMoreTransactions = transactions.length > INITIAL_VISIBLE_TRANSACTIONS;
  const hiddenCount = transactions.length - INITIAL_VISIBLE_TRANSACTIONS;

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!description.trim() || isNaN(numericAmount) || numericAmount <= 0) return;

    setSubmitting(true);

    const finalCategory =
      type === 'income'
        ? 'Salário / Renda'
        : type === 'investment'
        ? 'Caixinha / Reserva'
        : category;

    const { error } = await supabase.from('transactions').insert([
      {
        description: description.trim(),
        amount: numericAmount,
        type,
        category: finalCategory,
        is_essential: type === 'expense' ? isEssential : true,
        date,
      },
    ]);

    if (!error) {
      setDescription('');
      setAmount('');
      const txMonth = date.slice(0, 7);
      if (txMonth !== selectedMonth) {
        setSelectedMonth(txMonth);
      } else {
        await fetchTransactions();
      }
    }
    setSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    await supabase.from('transactions').delete().eq('id', id);
  };

  const healthBadgeStyles = {
    slate: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
    sky: 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border border-sky-500/30',
    amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30',
    rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30',
  }[analysis.health.statusColor];

  const healthBarColor = {
    slate: 'bg-slate-400',
    emerald: 'bg-emerald-500',
    sky: 'bg-sky-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
  }[analysis.health.statusColor];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-12 transition-colors">
      {/* Barra Superior */}
      <header className="bg-white/90 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 transition-colors">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg leading-tight">
                Gestor Inteligente
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                {userEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Seletor de Mês */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-1.5">
              <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
              />
            </div>

            {/* Botão Alternar Modo Claro / Escuro */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Botão Sair */}
            <button
              onClick={() => supabase.auth.signOut()}
              title="Sair da conta"
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* 1. Cards de Resumo Financeiro (4 Cards) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Entradas</span>
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(analysis.totalIncome)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Gastos Reais</span>
              <TrendingDown className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            </div>
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              {formatCurrency(analysis.totalExpense)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Guardado / Caixinha</span>
              <PiggyBank className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {formatCurrency(analysis.totalInvested)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Saldo Livre em Conta</span>
              <Wallet className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            </div>
            <p
              className={`text-2xl font-bold ${
                analysis.freeBalance >= 0
                  ? 'text-slate-900 dark:text-white'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(analysis.freeBalance)}
            </p>
          </div>
        </section>

        {/* 2. Painel de Análise Inteligente */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              Análise Inteligente & Recomendações
            </h2>
          </div>

          {/* Termômetro / Nota da Saúde Financeira */}
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Saúde Financeira do Mês
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {analysis.health.score}/100 pts
                </span>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${healthBadgeStyles}`}>
                  {analysis.health.label}
                </span>
              </div>
            </div>

            <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${healthBarColor}`}
                style={{ width: `${analysis.health.score}%` }}
              />
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              {analysis.health.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Card Meta de Caixinha */}
            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                <PiggyBank className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {analysis.remainingToSave > 0
                    ? 'Falta guardar para a meta (20%)'
                    : 'Meta de economia (20%) concluída!'}
                </p>
                <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {analysis.remainingToSave > 0
                    ? formatCurrency(analysis.remainingToSave)
                    : formatCurrency(analysis.totalInvested)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Meta ideal do mês: {formatCurrency(analysis.suggestedSavingsGoal)} • Já guardado:{' '}
                  {formatCurrency(analysis.totalInvested)}
                </p>
              </div>
            </div>

            {/* Card Teto Diário Baseado no Saldo Livre */}
            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-xl p-4 flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Teto seguro para gastar por dia ({analysis.remainingDays} dias rest.)
                </p>
                <p className="text-xl font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                  {formatCurrency(analysis.dailySpendingLimit)} / dia
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Considera apenas o saldo livre na sua conta movimentada.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {analysis.alerts.map((alert, idx) => {
              const styles = {
                danger:
                  'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300',
                warning:
                  'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300',
                success:
                  'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300',
                info:
                  'bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30 text-sky-800 dark:text-sky-300',
              }[alert.type];

              const Icon = {
                danger: ShieldAlert,
                warning: AlertTriangle,
                success: CheckCircle2,
                info: Info,
              }[alert.type];

              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${styles}`}
                >
                  <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">{alert.title}</p>
                    <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
                      {alert.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Grade Inferior: Novo Lançamento + Categorias + Histórico */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna Esquerda: Formulário Rápido */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleAddTransaction}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs"
            >
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                Novo Lançamento
              </h3>

              {/* Seletor: Despesa / Receita / Guardar na Caixinha */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    type === 'expense'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Despesa
                </button>
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    type === 'income'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Receita
                </button>
                <button
                  type="button"
                  onClick={() => setType('investment')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    type === 'investment'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Caixinha
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Descrição
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    type === 'expense'
                      ? 'Ex: Mercado, Aluguel, iFood...'
                      : type === 'income'
                      ? 'Ex: Salário, Freelance...'
                      : 'Ex: Caixinha Nubank, Reserva...'
                  }
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0,00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 [color-scheme:light] dark:[color-scheme:dark]"
                  />
                </div>
              </div>

              {type === 'investment' && (
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 text-xs text-indigo-700 dark:text-indigo-300 leading-relaxed">
                  Esse valor será descontado do seu <strong>Saldo Livre em Conta</strong> e somado à sua meta de economia, sem contar como gasto.
                </div>
              )}

              {type === 'expense' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Categoria
                    </label>
                    <select
                      value={category}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCategory(val);
                        setIsEssential(
                          !['Lazer & Delivery', 'Compras', 'Outros'].includes(val)
                        );
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                    <div>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        Este gasto é essencial?
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Ajuda a calcular onde você pode economizar
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEssential(!isEssential)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isEssential
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border border-sky-500/30'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {isEssential ? 'Sim, Essencial' : 'Não (Supérfluo)'}
                    </button>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>
                      {type === 'investment'
                        ? 'Registrar na Caixinha'
                        : 'Adicionar Lançamento'}
                    </span>
                  </>
                )}
              </button>
            </form>

            {/* Resumo por Categoria */}
            {analysis.categoryBreakdown.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3.5 shadow-xs">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                  Onde seu dinheiro está indo (Gastos)
                </h3>
                <div className="space-y-3">
                  {analysis.categoryBreakdown.map((cat) => (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                          {cat.name}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatCurrency(cat.amount)} ({cat.percentage.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${Math.min(100, cat.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Coluna Direita: Lista de Movimentações com Mostrar Mais / Menos */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                Movimentações do Mês ({transactions.length})
              </h3>

              {hasMoreTransactions && (
                <button
                  type="button"
                  onClick={() => setShowAllTransactions(!showAllTransactions)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  <span>{showAllTransactions ? 'Mostrar menos' : 'Ver todas'}</span>
                  {showAllTransactions ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-12 flex justify-center text-emerald-500">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-sm">
                Nenhuma movimentação registrada neste mês ainda.
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {visibleTransactions.map((t) => (
                    <div
                      key={t.id}
                      className="py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-slate-900 dark:text-white truncate">
                            {t.description}
                          </p>
                          {t.type === 'expense' && !t.is_essential && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 shrink-0">
                              Supérfluo
                            </span>
                          )}
                          {t.type === 'investment' && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
                              Caixinha
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {t.category} •{' '}
                          {new Date(t.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-sm font-semibold ${
                            t.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : t.type === 'investment'
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {t.type === 'income' ? '+' : t.type === 'investment' ? '→' : '-'}{' '}
                          {formatCurrency(Number(t.amount))}
                        </span>
                        <button
                          onClick={() => handleDelete(t.id)}
                          title="Excluir"
                          className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Botão Mostrar Mais / Mostrar Menos no Rodapé */}
                {hasMoreTransactions && (
                  <button
                    type="button"
                    onClick={() => setShowAllTransactions(!showAllTransactions)}
                    className="w-full mt-3 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {showAllTransactions ? (
                      <>
                        <ChevronUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Mostrar menos</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Mostrar mais ({hiddenCount} restantes)</span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}