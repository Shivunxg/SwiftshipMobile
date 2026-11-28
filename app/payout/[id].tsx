import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { fmtINR, fmtDate } from '../../lib/format';
import { usePayoutDetail } from '../../hooks/useOrders';

function InfoRow({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, valueColor ? { color: valueColor } : {}]}>{value}</Text>
    </View>
  );
}

function DeductionRow({ label, value, negative, bold }: {
  label: string; value: number; negative?: boolean; bold?: boolean;
}) {
  const color = bold ? Colors.success : negative ? Colors.error : Colors.fg;
  return (
    <View style={s.deductRow}>
      <Text style={[s.deductLabel, bold && { fontWeight: '700', color: Colors.fg }]}>{label}</Text>
      <Text style={[s.deductVal, { color }, bold && { fontSize: 16, fontWeight: '800' }]}>
        {negative ? '-' : ''}₹{fmtINR(value)}
      </Text>
    </View>
  );
}

type LifecycleStep = {
  label: string;
  sub: string;
  done: boolean;
};

function Timeline({ steps }: { steps: LifecycleStep[] }) {
  return (
    <View style={s.timeline}>
      {steps.map((step, i) => (
        <View key={i} style={s.timelineItem}>
          <View style={s.timelineLeft}>
            <View style={[s.timelineDot, step.done ? s.timelineDotDone : s.timelineDotPending]}>
              <Text style={s.timelineDotTxt}>{step.done ? '✓' : '·'}</Text>
            </View>
            {i < steps.length - 1 && (
              <View style={[s.timelineLine, step.done && s.timelineLineDone]} />
            )}
          </View>
          <View style={s.timelineBody}>
            <Text style={[s.timelineLabel, !step.done && { color: Colors.fg2 }]}>{step.label}</Text>
            <Text style={s.timelineSub}>{step.sub}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function statusLabel(status: string): { text: string; color: string } {
  switch (status) {
    case 'PROCESSED':      return { text: 'Remitted to Merchant', color: Colors.success };
    case 'CASH_COLLECTED': return { text: 'Cash Collected by Courier', color: Colors.warning };
    default:               return { text: 'Pending with Courier', color: Colors.warning };
  }
}

export default function PayoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: detail, isLoading, isError } = usePayoutDetail(Number(id));

  if (isLoading) return <ActivityIndicator color={Colors.accent} style={{ flex: 1, backgroundColor: Colors.bg }} />;

  if (isError || !detail) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={s.back}>‹</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Payout Detail</Text>
        </View>
        <View style={s.errorBox}>
          <Text style={s.errorTxt}>Payout detail not available</Text>
          <TouchableOpacity style={s.goBackBtn} onPress={() => router.back()}>
            <Text style={s.goBackTxt}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { text: remittanceLabel, color: remittanceColor } = statusLabel(detail.status);

  // Compute net from parts if not provided
  const totalDeductions = detail.freightCharge + detail.codHandlingCharge + detail.reverseCharge + detail.weightCharge;
  const displayNet = detail.netPayout > 0 ? detail.netPayout : Math.max(0, detail.codAmount - totalDeductions);

  // Lifecycle timeline
  const isCashCollected = detail.status === 'CASH_COLLECTED' || detail.status === 'PROCESSED';
  const isRemitted      = detail.status === 'PROCESSED';
  const lifecycleSteps: LifecycleStep[] = [
    {
      label: 'Order Delivered / COD Queued',
      sub:   detail.createdAt ? `Queued ${fmtDate(detail.createdAt)}` : 'Delivery confirmed',
      done:  true,
    },
    {
      label: 'Cash Collected by Courier',
      sub:   isCashCollected ? 'Remittance confirmed by courier' : 'Courier remittance confirmation pending',
      done:  isCashCollected,
    },
    {
      label: 'Settled via Bank Transfer (T+2 Days)',
      sub:   isRemitted
        ? `Settled ${fmtDate(detail.releasedAt)}`
        : detail.expectedDate
          ? `Expected by ${fmtDate(detail.expectedDate)} (Postpaid Credit terms)`
          : 'Pending courier confirmation',
      done:  isRemitted,
    },
  ];

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={s.back}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>COD {detail.orderNumber || `#${detail.orderId}`}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Hero — net payable */}
        <View style={s.heroCard}>
          <Text style={s.heroLabel}>Net Payable</Text>
          <Text style={s.heroAmount}>₹{fmtINR(displayNet)}</Text>
          <View style={[s.remittanceBadge, { backgroundColor: `${remittanceColor}18` }]}>
            <Text style={[s.remittanceTxt, { color: remittanceColor }]}>⬤ {remittanceLabel}</Text>
          </View>
        </View>

        {/* Order info */}
        <View style={s.card}>
          <InfoRow label="Billing Mode"           value="Postpaid (T+2)" />
          <View style={s.divider} />
          <InfoRow label="Expected Settlement"
                   value={detail.expectedDate ? fmtDate(detail.expectedDate) : 'T+2 from delivery'} />
          <View style={s.divider} />
          <InfoRow label="Order Reference"
                   value={detail.orderNumber || detail.orderId}
                   valueColor={Colors.accent} />
          <View style={s.divider} />
          {detail.awbNumber ? (
            <>
              <InfoRow label="AWB Number" value={detail.awbNumber} />
              <View style={s.divider} />
            </>
          ) : null}
          {detail.courierPartner ? (
            <>
              <InfoRow label="Courier" value={detail.courierPartner} />
              <View style={s.divider} />
            </>
          ) : null}
          <InfoRow label="Created" value={fmtDate(detail.createdAt)} />
        </View>

        {/* Deductions breakup */}
        <Text style={s.sectionHead}>POSTPAID / CREDIT SETTLEMENT DEDUCTIONS</Text>
        <View style={s.card}>
          <DeductionRow label="Gross COD Collected"       value={detail.codAmount} />
          {detail.freightCharge > 0 && (
            <>
              <View style={s.divider} />
              <DeductionRow label="Less: Freight / Courier Charges" value={detail.freightCharge} negative />
            </>
          )}
          {detail.codHandlingCharge > 0 && (
            <>
              <View style={s.divider} />
              <DeductionRow label="Less: COD Commission (1.5%)" value={detail.codHandlingCharge} negative />
            </>
          )}
          {detail.weightCharge > 0 && (
            <>
              <View style={s.divider} />
              <DeductionRow label="Less: Weight Charge" value={detail.weightCharge} negative />
            </>
          )}
          {detail.reverseCharge > 0 && (
            <>
              <View style={s.divider} />
              <DeductionRow label="Less: Reverse Charge" value={detail.reverseCharge} negative />
            </>
          )}
          <View style={[s.divider, { backgroundColor: Colors.border, marginVertical: 8 }]} />
          <DeductionRow label="Net Settlement Payout" value={displayNet} bold />
        </View>

        {/* COD Remittance Lifecycle */}
        <Text style={s.sectionHead}>COD REMITTANCE LIFECYCLE</Text>
        <View style={s.card}>
          <Timeline steps={lifecycleSteps} />
        </View>

        {/* Bank Transfer Remittance Schedule */}
        <View style={s.infoCard}>
          <View style={s.infoCardIcon}>
            <Text style={{ fontSize: 20 }}>🏛️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.infoCardTitle}>Bank Transfer Remittance Schedule</Text>
            <Text style={s.infoCardBody}>
              All COD payouts are settled via bank transfer (NEFT/IMPS) as per your committed seller settlement date. Once finance marks the batch settled in SwiftShip, the status updates automatically here and moves to Processed.
            </Text>
          </View>
        </View>

        {detail.remark ? (
          <>
            <Text style={s.sectionHead}>REMARKS</Text>
            <View style={s.card}>
              <Text style={s.remarkTxt}>{detail.remark}</Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: Colors.bg },

  header:      { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  back:        { fontSize: 26, color: Colors.accent, fontWeight: '300', lineHeight: 30 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.fg, flex: 1 },

  heroCard:    { margin: 16, marginBottom: 10, backgroundColor: Colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: Colors.border, alignItems: 'flex-start', gap: 8 },
  heroLabel:   { fontSize: 11, color: Colors.fg2, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.6 },
  heroAmount:  { fontSize: 36, fontWeight: '900', color: Colors.fg, letterSpacing: -1 },
  remittanceBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  remittanceTxt:   { fontSize: 11, fontWeight: '700' },

  card:        { marginHorizontal: 16, marginBottom: 10, backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 4 },

  sectionHead: { fontSize: 10, fontWeight: '700', color: Colors.fg2, textTransform: 'uppercase', letterSpacing: 0.8, marginHorizontal: 16, marginBottom: 6, marginTop: 10 },

  infoRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  infoLabel:   { fontSize: 12, color: Colors.fg2 },
  infoValue:   { fontSize: 13, fontWeight: '600', color: Colors.fg, maxWidth: '60%', textAlign: 'right' },

  divider:     { height: 1, backgroundColor: Colors.border },

  deductRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11 },
  deductLabel: { fontSize: 13, color: Colors.fg, flex: 1 },
  deductVal:   { fontSize: 14, fontWeight: '600' },

  // Timeline
  timeline:        { paddingVertical: 8 },
  timelineItem:    { flexDirection: 'row', gap: 12 },
  timelineLeft:    { alignItems: 'center', width: 28 },
  timelineDot:     { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  timelineDotDone: { backgroundColor: Colors.successDim, borderWidth: 2, borderColor: Colors.success },
  timelineDotPending:{ backgroundColor: Colors.surface2 ?? Colors.surface, borderWidth: 2, borderColor: Colors.border },
  timelineDotTxt:  { fontSize: 12, fontWeight: '700', color: Colors.success },
  timelineLine:    { flex: 1, width: 2, backgroundColor: Colors.border, marginVertical: 4 },
  timelineLineDone:{ backgroundColor: Colors.success },
  timelineBody:    { flex: 1, paddingBottom: 20, paddingTop: 4 },
  timelineLabel:   { fontSize: 13, fontWeight: '600', color: Colors.fg, marginBottom: 3 },
  timelineSub:     { fontSize: 11, color: Colors.fg2, lineHeight: 16 },

  remarkTxt:   { fontSize: 13, color: Colors.fg2, paddingVertical: 12, lineHeight: 20 },

  infoCard:      { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginTop: 6, marginBottom: 10, backgroundColor: Colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  infoCardIcon:  { width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.accentDim, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  infoCardTitle: { fontSize: 13, fontWeight: '700', color: Colors.fg, marginBottom: 6 },
  infoCardBody:  { fontSize: 12, color: Colors.fg2, lineHeight: 18 },

  errorBox:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorTxt:    { fontSize: 15, color: Colors.fg2, marginBottom: 20 },
  goBackBtn:   { backgroundColor: Colors.accent, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  goBackTxt:   { color: '#fff', fontWeight: '700', fontSize: 14 },
});

export { ErrorBoundary } from '../../components/ErrorBoundary';
