import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheetModal } from './BottomSheetModal';
import { useTheme } from '../context/ThemeContext';

interface CalculatorModalProps {
  visible: boolean;
  initialValue: string;
  onClose: () => void;
  onConfirm: (val: string) => void;
}

function evalExpr(expr: string): number {
  const clean = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/[^0-9.+\-*/() ]/g, '');
  if (!clean.trim()) return 0;
  try {
    // Safe token parser for +, -, *, /
    const tokens = clean.match(/(\d+\.?\d*|[+\-*/])/g);
    if (!tokens || !tokens.length) return 0;
    const nums: number[] = [];
    const ops: string[] = [];
    const prec = (o: string) => (o === '*' || o === '/' ? 2 : 1);
    const apply = () => {
      const b = nums.pop() ?? 0;
      const a = nums.pop() ?? 0;
      const op = ops.pop();
      if (op === '+') nums.push(a + b);
      else if (op === '-') nums.push(a - b);
      else if (op === '*') nums.push(a * b);
      else if (op === '/') nums.push(b === 0 ? 0 : a / b);
    };
    for (const tk of tokens) {
      if (/^[+\-*/]$/.test(tk)) {
        while (ops.length && prec(ops[ops.length - 1]) >= prec(tk)) apply();
        ops.push(tk);
      } else {
        nums.push(parseFloat(tk) || 0);
      }
    }
    while (ops.length) apply();
    const res = nums[0] ?? 0;
    return Number.isFinite(res) ? Math.round(res * 100) / 100 : 0;
  } catch {
    return 0;
  }
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({
  visible,
  initialValue,
  onClose,
  onConfirm,
}) => {
  const { theme } = useTheme();
  const [expr, setExpr] = useState(initialValue || '0');

  useEffect(() => {
    if (visible) setExpr((initialValue || '0').replace(/,/g, ''));
  }, [visible]);

  const handleKey = (k: string) => {
    if (k === 'AC') {
      setExpr('0');
      return;
    }
    if (k === 'C') {
      setExpr((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
      return;
    }
    if (k === '=') {
      const val = evalExpr(expr);
      onConfirm(String(val));
      onClose();
      return;
    }
    setExpr((prev) => (prev === '0' && /[0-9]/.test(k) ? k : prev + k));
  };

  const keys = ['AC', 'C', '÷', '×', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '.', '0', '='];

  return (
    <BottomSheetModal visible={visible} title="Calculator" onClose={onClose}>
      <View style={[styles.display, { backgroundColor: theme.surfaceMuted }]}>
        <Text style={[styles.displayText, { color: theme.textPrimary }]} numberOfLines={1}>
          {expr}
        </Text>
      </View>
      <View style={styles.grid}>
        {keys.map((k) => {
          const isEq = k === '=';
          const isOp = ['÷', '×', '−', '+'].includes(k);
          const isAc = k === 'AC';
          return (
            <Pressable
              key={k}
              onPress={() => handleKey(k)}
              style={[
                styles.key,
                isEq ? styles.keyWide : undefined,
                {
                  backgroundColor: isEq
                    ? theme.brand
                    : isAc
                    ? theme.dangerSoft
                    : isOp
                    ? theme.brandSoft
                    : theme.surfaceMuted,
                },
              ]}
            >
              <Text
                style={[
                  styles.keyText,
                  {
                    color: isEq
                      ? '#FFFFFF'
                      : isAc
                      ? theme.danger
                      : isOp
                      ? theme.brand
                      : theme.textPrimary,
                  },
                ]}
              >
                {k}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  display: {
    borderRadius: 18,
    padding: 16,
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  displayText: {
    fontSize: 28,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  key: {
    width: '23%',
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyWide: {
    width: '74%',
  },
  keyText: {
    fontSize: 18,
    fontWeight: '700',
  },
});
