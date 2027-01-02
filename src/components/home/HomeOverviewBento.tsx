import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Line, Polyline } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import type { HomeOverviewStyle, HomeWidgetsConfig, ProfileData, ScreenName } from '../../types';
import type { TotalsSummary } from '../../context/FinoraContext';

interface HomeOverviewBentoProps {
  overviewStyle: HomeOverviewStyle;
  cardRadius: number;
  profile: ProfileData;
  totals: TotalsSummary;
  monthLabel: string;
  monthShort: string;
  activeAccountsCount: number;
  openLendCount: number;
  topCat: { name: string; amount: number; pct: number } | null;
  vsLastMonthPct: number;
  lastMonthExp: number;
  thisWeekExp: number;
  last30Exp: number;
  projectedMonthEnd: number;
  isWidgetOn: (key: keyof HomeWidgetsConfig) => boolean;
  masked: (val: string) => string;
  fmtShort: (n: number, code?: string) => string;
  curOf: (accId: string) => string;
  navigate: (screen: ScreenName) => void;
  onRunTemplate: (tpl: ProfileData['templates'][number]) => void;
  onAddTemplate: () => void;
}

export const HomeOverviewBento: React.FC<HomeOverviewBentoProps> = ({
  overviewStyle,
  cardRadius,
  profile,
  totals,
  monthLabel,
  monthShort,
  activeAccountsCount,
  openLendCount,
  topCat,
  vsLastMonthPct,
  lastMonthExp,
  thisWeekExp,
  last30Exp,
  projectedMonthEnd,
  isWidgetOn,
  masked,
  fmtShort,
  curOf,
  navigate,
  onRunTemplate,
  onAddTemplate,
}) => {
  const { theme } = useTheme();
  const isClassic = overviewStyle === 'Classic';
  const halfStyle = { width: isClassic ? ('100%' as const) : ('48.3%' as const) };
  const cardBase = {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: cardRadius,
  };
  const overSpend = totals.totalOut > totals.totalIn;
  const activeDaysCount = totals.activeDays.size;

  return (
    <View style={styles.grid}>
      {/* 1. Accounts (FULL WIDTH — 3-segment color bar) */}
      {isWidgetOn('accountsCard') && (
        <Pressable onPress={() => navigate('accounts')} style={[styles.fullCard, cardBase]}>
          <View style={styles.rowBetween}>
            <View style={styles.headRow}>
              <Ionicons name="business-outline" size={14} color={theme.brand} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Accounts</Text>
            </View>
            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>
              {activeAccountsCount} {activeAccountsCount === 1 ? 'account' : 'accounts'}
            </Text>
          </View>
          <Text style={[styles.bigNum, { color: theme.textPrimary }]}>
            {masked(fmtShort(totals.totalBalance))}
          </Text>
          <View style={[styles.segTrack, { backgroundColor: theme.surfaceMuted }]}>
            <View style={[styles.segBar, { flex: 0.65, backgroundColor: theme.brand }]} />
            <View style={[styles.segBar, { flex: 0.2, backgroundColor: '#16A34A' }]} />
            <View style={[styles.segBar, { flex: 0.15, backgroundColor: '#7C3AED' }]} />
          </View>
        </Pressable>
      )}

      {/* 2. Reports (HALF — mini ring + In/Out legend) */}
      {isWidgetOn('reportsCard') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.rowBetween}>
            <View style={styles.headRow}>
              <Ionicons name="pie-chart-outline" size={14} color={theme.danger} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Reports</Text>
            </View>
            {overSpend && (
              <View style={[styles.alertDot, { backgroundColor: theme.danger }]}>
                <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>!</Text>
              </View>
            )}
          </View>
          <View style={{ marginTop: 8 }}>
            <Text style={[styles.medNum, { color: theme.textPrimary }]} numberOfLines={1}>
              {masked(fmtShort(totals.kept))}{' '}
              <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>net</Text>
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <View
                style={[
                  styles.miniRing,
                  { borderColor: totals.totalOut > 0 ? theme.danger : theme.brand },
                ]}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.brand }} numberOfLines={1}>
                  ● In {masked(fmtShort(totals.totalIn))}
                </Text>
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.danger, marginTop: 1 }} numberOfLines={1}>
                  ● Out {masked(fmtShort(totals.totalOut))}
                </Text>
              </View>
            </View>
          </View>
        </Pressable>
      )}

      {/* 3. Budgets (HALF) */}
      {isWidgetOn('budgetsCard') && (
        <Pressable onPress={() => navigate('budget')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="wallet-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Budgets</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            {profile.monthlyBudget > 0 ? (
              <>
                <Text style={[styles.medNum, { color: theme.textPrimary }]}>{totals.budgetPct}% used</Text>
                <Text style={[styles.subText, { color: theme.textMuted }]} numberOfLines={1}>
                  {masked(fmtShort(totals.monthlyRemaining))} left
                </Text>
              </>
            ) : (
              <Text style={[styles.subText, { color: theme.textMuted }]}>No budgets yet</Text>
            )}
          </View>
          <Text style={[styles.ctaText, { color: theme.brand }]}>+ Add budget</Text>
        </Pressable>
      )}

      {/* 4. Assets (HALF) */}
      {isWidgetOn('assetsCard') && (
        <Pressable onPress={() => navigate('networth')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="diamond-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Assets</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            {profile.assets.length > 0 ? (
              <>
                <Text style={[styles.medNum, { color: theme.textPrimary }]} numberOfLines={1}>
                  {masked(fmtShort(totals.assetsTotal))}
                </Text>
                <Text style={[styles.subText, { color: theme.textMuted }]}>{profile.assets.length} tracked</Text>
              </>
            ) : (
              <Text style={[styles.subText, { color: theme.textMuted }]}>Nothing tracked yet</Text>
            )}
          </View>
          <Text style={[styles.ctaText, { color: theme.brand }]}>+ Add asset</Text>
        </Pressable>
      )}

      {/* 5. Bill splitter (HALF) */}
      {isWidgetOn('billSplitter') && (
        <Pressable onPress={() => navigate('split')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="cut-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Bill splitter</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            <Text style={[styles.subText, { color: theme.textMuted }]}>Split with friends</Text>
          </View>
          <Text style={[styles.ctaText, { color: theme.brand }]}>+ Split a bill</Text>
        </Pressable>
      )}

      {/* 6. Lend & borrow (HALF) */}
      {isWidgetOn('lendBorrow') && (
        <Pressable onPress={() => navigate('lendborrow')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="people-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Lend & borrow</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            {openLendCount > 0 ? (
              <>
                <Text style={[styles.medNum, { color: theme.textPrimary }]}>{openLendCount} open</Text>
                <Text style={[styles.subText, { color: theme.textMuted }]} numberOfLines={1}>
                  {profile.lendBorrow.find((x) => !x.settled)?.person || 'Active entry'}
                </Text>
              </>
            ) : (
              <Text style={[styles.subText, { color: theme.textMuted }]} numberOfLines={1}>
                Nothing lent or borrowed
              </Text>
            )}
          </View>
          <Text style={[styles.ctaText, { color: theme.brand }]}>+ Add entry</Text>
        </Pressable>
      )}

      {/* 7. Loans (HALF) */}
      {isWidgetOn('loansCard') && (
        <Pressable onPress={() => navigate('networth')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="calculator-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Loans</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            {profile.loans.length > 0 ? (
              <>
                <Text style={[styles.medNum, { color: theme.textPrimary }]}>{profile.loans.length} active</Text>
                <Text style={[styles.subText, { color: theme.textMuted }]} numberOfLines={1}>
                  {profile.loans[0].name}
                </Text>
              </>
            ) : (
              <Text style={[styles.subText, { color: theme.textMuted }]}>No loans yet</Text>
            )}
          </View>
          <Text style={[styles.ctaText, { color: theme.brand }]}>+ Add loan</Text>
        </Pressable>
      )}

      {/* 8. Goals (HALF) */}
      {isWidgetOn('goals') && (
        <Pressable onPress={() => navigate('goals')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="flag-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Goals</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            {profile.goals.length > 0 ? (
              <>
                <Text style={[styles.medNum, { color: theme.textPrimary }]}>{profile.goals.length} active</Text>
                <Text style={[styles.subText, { color: theme.textMuted }]} numberOfLines={1}>
                  {profile.goals[0].name}
                </Text>
              </>
            ) : (
              <Text style={[styles.subText, { color: theme.textMuted }]}>No goals yet</Text>
            )}
          </View>
          <Text style={[styles.ctaText, { color: theme.brand }]}>+ Add goal</Text>
        </Pressable>
      )}

      {/* 9. Labels (HALF) */}
      {isWidgetOn('labels') && (
        <Pressable onPress={() => navigate('search')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="pricetag-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Labels</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            {profile.labels.length > 0 ? (
              <>
                <Text style={[styles.medNum, { color: theme.textPrimary }]}>{profile.labels.length} labels</Text>
                <Text style={[styles.subText, { color: theme.textMuted }]} numberOfLines={1}>
                  #{profile.labels[0]}
                </Text>
              </>
            ) : (
              <Text style={[styles.subText, { color: theme.textMuted }]}>No labels yet</Text>
            )}
          </View>
          <Text style={[styles.ctaText, { color: theme.brand }]}>Manage →</Text>
        </Pressable>
      )}

      {/* 10. Analytics (FULL WIDTH — 6-month mini bar chart) */}
      {isWidgetOn('analyticsCard') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.fullCard, cardBase]}>
          <View style={styles.rowBetween}>
            <View style={styles.headRow}>
              <Ionicons name="bar-chart-outline" size={14} color={theme.brand} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Analytics</Text>
            </View>
            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>Last 6 months</Text>
          </View>
          <View style={[styles.rowBetween, { alignItems: 'flex-end', marginTop: 10 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.brand }}>
                {vsLastMonthPct >= 0 ? '↗' : '↓'} {Math.abs(vsLastMonthPct)}%{' '}
                <Text style={{ fontSize: 12, fontWeight: '500', color: theme.textMuted }}>vs last month</Text>
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                {totals.totalOut > 0
                  ? `Spent ${masked(fmtShort(totals.totalOut))} in ${monthLabel}`
                  : `Saved ${masked(fmtShort(lastMonthExp))} vs last month`}
              </Text>
            </View>
            <View style={styles.miniBarsRow}>
              {['A', 'S', 'O', 'N', 'D', 'J'].map((m, i) => {
                const h =
                  i === 4
                    ? lastMonthExp > 0
                      ? 26
                      : 5
                    : i === 5
                    ? totals.totalOut > 0
                      ? 32
                      : 5
                    : 5;
                return (
                  <View key={`${m}-${i}`} style={{ alignItems: 'center', gap: 3 }}>
                    <View
                      style={{
                        width: 11,
                        height: h,
                        borderTopLeftRadius: 4,
                        borderTopRightRadius: 4,
                        backgroundColor: i === 5 ? theme.brand : theme.border,
                      }}
                    />
                    <Text style={{ fontSize: 9, color: theme.textMuted }}>{m}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </Pressable>
      )}

      {/* 11. Recurring (FULL WIDTH — compact row with right CTA) */}
      {isWidgetOn('recurringCard') && (
        <Pressable
          onPress={() => navigate('recurring')}
          style={[styles.fullCard, cardBase, styles.rowBetween]}
        >
          <View style={{ flex: 1, paddingRight: 10 }}>
            <View style={styles.headRow}>
              <Ionicons name="repeat-outline" size={14} color={theme.brand} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Recurring</Text>
            </View>
            <Text style={[styles.subText, { color: theme.textMuted, marginTop: 4 }]} numberOfLines={1}>
              {profile.recurring.length > 0
                ? `${profile.recurring.length} scheduled · ${profile.recurring[0].title}`
                : 'No recurring payments'}
            </Text>
          </View>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>+ Add recurring</Text>
        </Pressable>
      )}

      {/* 12. Categories (FULL WIDTH — colored top-category bar) */}
      {isWidgetOn('categoriesCard') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.fullCard, cardBase]}>
          <View style={styles.rowBetween}>
            <View style={styles.headRow}>
              <Ionicons name="shapes-outline" size={14} color={theme.brand} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Categories</Text>
            </View>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>{monthLabel}</Text>
          </View>
          {topCat ? (
            <>
              <Text style={[styles.bigNum, { color: theme.textPrimary, fontSize: 18 }]}>
                {masked(fmtShort(totals.totalOut))}
              </Text>
              <View style={[styles.catBarPill, { backgroundColor: theme.brand }]}>
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>{topCat.name}</Text>
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                  {masked(fmtShort(topCat.amount))}
                </Text>
              </View>
            </>
          ) : (
            <Text style={[styles.subText, { color: theme.textMuted, marginTop: 6 }]}>
              Nothing spent this month
            </Text>
          )}
        </Pressable>
      )}

      {/* 13. This week vs last (HALF — 7-day M T W T F S S mini bars) */}
      {isWidgetOn('weekVsLast') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>This week</Text>
            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>vs last</Text>
          </View>
          <Text style={[styles.medNum, { color: theme.textPrimary, marginTop: 6 }]} numberOfLines={1}>
            {masked(fmtShort(thisWeekExp))}
          </Text>
          <View style={[styles.rowBetween, { alignItems: 'flex-end', height: 38, marginTop: 8 }]}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <View key={`${d}-${i}`} style={{ alignItems: 'center', gap: 3 }}>
                <View
                  style={{
                    width: 6,
                    height: i === 3 ? 20 : i === 4 ? (thisWeekExp > 0 ? 24 : 5) : 5,
                    borderRadius: 999,
                    backgroundColor: i === 4 ? theme.brand : theme.border,
                  }}
                />
                <Text style={{ fontSize: 9, color: theme.textMuted }}>{d}</Text>
              </View>
            ))}
          </View>
        </Pressable>
      )}

      {/* 14. Last 30 days (HALF — SVG sparkline) */}
      {isWidgetOn('last30Days') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="trending-up-outline" size={14} color={theme.brand} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>Last 30 days</Text>
          </View>
          <Text style={[styles.medNum, { color: theme.textPrimary, marginTop: 6 }]} numberOfLines={1}>
            {masked(fmtShort(last30Exp))}
          </Text>
          <View style={{ marginTop: 8, height: 36 }}>
            <Svg width="100%" height={36} viewBox="0 0 120 36">
              <Polyline
                fill="none"
                stroke={theme.brand}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="4,32 76,32 96,15 116,6"
              />
            </Svg>
          </View>
        </Pressable>
      )}

      {/* 15. Places (HALF) */}
      {isWidgetOn('placesCard') && (
        <Pressable onPress={() => navigate('search')} style={[styles.halfCard, halfStyle, cardBase, { minHeight: 84 }]}>
          <View style={styles.headRow}>
            <Ionicons name="location-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Places</Text>
          </View>
          <Text style={[styles.subText, { color: theme.textMuted, marginTop: 8 }]} numberOfLines={2}>
            {topCat ? `${totals.expenseCount} spots · ${topCat.name}` : 'No places this month'}
          </Text>
        </Pressable>
      )}

      {/* 16. People (HALF) */}
      {isWidgetOn('peopleCard') && (
        <Pressable onPress={() => navigate('lendborrow')} style={[styles.halfCard, halfStyle, cardBase, { minHeight: 84 }]}>
          <View style={styles.headRow}>
            <Ionicons name="person-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>People</Text>
          </View>
          <Text style={[styles.subText, { color: theme.textMuted, marginTop: 8 }]} numberOfLines={2}>
            {profile.lendBorrow.length > 0
              ? `${profile.lendBorrow.length} people · ${profile.lendBorrow[0].person}`
              : 'No balances this month'}
          </Text>
        </Pressable>
      )}

      {/* 17. Spending habits (FULL WIDTH — circular score ring) */}
      {isWidgetOn('habits') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.fullCard, cardBase]}>
          <View style={styles.headRow}>
            <Ionicons name="pulse-outline" size={14} color={theme.brand} />
            <Text style={[styles.headLabel, { color: theme.textMuted }]}>Spending habits</Text>
          </View>
          <View style={[styles.rowBetween, { marginTop: 10 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.scoreRing, { borderColor: theme.brand }]}>
                <Text style={{ fontSize: 13, fontWeight: '900', color: theme.textPrimary }}>
                  {totals.habitsScore}
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
                  {totals.habitsScore}{' '}
                  <Text style={{ fontSize: 12, fontWeight: '500', color: theme.textMuted }}>of 100</Text>
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  {totals.habitsScore >= 75 ? 'Healthy pace' : 'Watch daily spend'}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                {topCat ? topCat.name : 'Food'}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>
                {topCat ? `${topCat.pct}%` : '↓ 0%'}
              </Text>
            </View>
          </View>
        </Pressable>
      )}

      {/* 18. Templates (FULL WIDTH — pill chips + Add template) */}
      {isWidgetOn('templates') && (
        <View style={[styles.fullCard, cardBase]}>
          <View style={styles.rowBetween}>
            <View style={styles.headRow}>
              <Ionicons name="layers-outline" size={14} color={theme.brand} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Templates</Text>
            </View>
            <Pressable onPress={onAddTemplate}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>+ Add template</Text>
            </Pressable>
          </View>
          {profile.templates.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {profile.templates.map((tp) => (
                <Pressable
                  key={tp.id}
                  onPress={() => onRunTemplate(tp)}
                  style={[styles.tplPill, { backgroundColor: theme.brandSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>
                    {tp.title} · {masked(fmtShort(tp.amount, curOf(tp.accountId)))}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <Text style={[styles.subText, { color: theme.textMuted, marginTop: 6 }]}>No templates yet</Text>
          )}
        </View>
      )}

      {/* 19. Calendar (HALF — 7x3 mini heatmap) */}
      {isWidgetOn('calendar') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.rowBetween}>
            <View style={styles.headRow}>
              <Ionicons name="calendar-outline" size={14} color={theme.brand} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Calendar</Text>
            </View>
            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>{monthShort}</Text>
          </View>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary, marginTop: 6 }}>
            {activeDaysCount > 0 ? `${activeDaysCount} active ${activeDaysCount === 1 ? 'day' : 'days'}` : 'No days yet'}
          </Text>
          <View style={styles.heatGrid}>
            {Array.from({ length: 21 }).map((_, idx) => {
              const active = totals.activeDays.has(idx + 1);
              return (
                <View
                  key={idx}
                  style={[
                    styles.heatCell,
                    { backgroundColor: active ? theme.brand : theme.surfaceMuted },
                  ]}
                />
              );
            })}
          </View>
          <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 6 }}>
            {totals.expenseCount} {totals.expenseCount === 1 ? 'transaction' : 'transactions'}
          </Text>
        </Pressable>
      )}

      {/* 20. Trend (HALF — dashed SVG trend line) */}
      {isWidgetOn('trendCard') && (
        <Pressable onPress={() => navigate('reports')} style={[styles.halfCard, halfStyle, cardBase]}>
          <View style={styles.rowBetween}>
            <View style={styles.headRow}>
              <Ionicons name="trending-down-outline" size={14} color={theme.brand} />
              <Text style={[styles.headLabel, { color: theme.textMuted }]}>Trend</Text>
            </View>
            <Text style={{ fontSize: 10, color: theme.textMuted }}>by end</Text>
          </View>
          <Text style={[styles.medNum, { color: theme.danger, marginTop: 6 }]} numberOfLines={1}>
            {masked(fmtShort(projectedMonthEnd))}
          </Text>
          <View style={{ marginTop: 4, height: 32 }}>
            <Svg width="100%" height={32} viewBox="0 0 120 32">
              <Line x1="4" y1="8" x2="116" y2="8" stroke="#94A3B8" strokeDasharray="3,3" strokeWidth="1" />
              <Line x1="4" y1="8" x2="116" y2="26" stroke={theme.danger} strokeDasharray="4,3" strokeWidth="2" />
            </Svg>
          </View>
          <Text style={{ fontSize: 10, color: theme.textMuted }}>
            Now {masked(fmtShort(-totals.totalOut))}
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  fullCard: {
    width: '100%',
    padding: 14,
    borderWidth: 1,
  },
  halfCard: {
    padding: 14,
    borderWidth: 1,
    minHeight: 118,
    justifyContent: 'space-between',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  bigNum: {
    fontSize: 21,
    fontWeight: '800',
    marginTop: 6,
  },
  medNum: {
    fontSize: 16,
    fontWeight: '800',
  },
  subText: {
    fontSize: 11.5,
    marginTop: 2,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
  },
  segTrack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    gap: 2,
    marginTop: 10,
  },
  segBar: {
    height: '100%',
    borderRadius: 999,
  },
  alertDot: {
    width: 17,
    height: 17,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniRing: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 4,
  },
  miniBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: 44,
  },
  catBarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 8,
  },
  scoreRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tplPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  heatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    marginTop: 8,
  },
  heatCell: {
    width: '12.2%',
    height: 8,
    borderRadius: 2,
  },
});
