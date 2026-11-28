import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';

interface Props {
  children: React.ReactNode;
  /** If true, shows a compact inline error card instead of full-screen */
  inline?: boolean;
  /** Label shown on the primary action button */
  actionLabel?: string;
  onAction?: () => void;
}

interface State {
  error: Error | null;
  showDetails: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, showDetails: false };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Log to console so the developer can see it
    console.error('[ErrorBoundary]', error.message, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ error: null, showDetails: false });
  };

  handleGoHome = () => {
    this.setState({ error: null, showDetails: false });
    try { router.replace('/(tabs)'); } catch (_) {}
  };

  render() {
    const { error, showDetails } = this.state;
    const { inline, actionLabel, onAction } = this.props;

    if (!error) return this.props.children;

    if (inline) {
      return (
        <View style={s.inlineBox}>
          <Text style={s.inlineIcon}>⚠️</Text>
          <Text style={s.inlineMsg}>Something went wrong loading this section.</Text>
          <TouchableOpacity onPress={this.handleRetry}>
            <Text style={s.inlineRetry}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={s.full}>
        <View style={s.iconRow}>
          <Text style={s.bigIcon}>🚧</Text>
        </View>
        <Text style={s.heading}>Something went wrong</Text>
        <Text style={s.sub}>
          This screen ran into an error. Your data is safe — tap below to go back to the dashboard.
        </Text>

        <View style={s.btnRow}>
          <TouchableOpacity style={s.btnPrimary} onPress={this.handleGoHome}>
            <Text style={s.btnPrimaryTxt}>Go to Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSecondary} onPress={this.handleRetry}>
            <Text style={s.btnSecondaryTxt}>Try Again</Text>
          </TouchableOpacity>
        </View>

        {actionLabel && onAction ? (
          <TouchableOpacity style={s.btnAlt} onPress={() => { onAction(); this.handleRetry(); }}>
            <Text style={s.btnAltTxt}>{actionLabel}</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={s.detailToggle} onPress={() => this.setState(prev => ({ showDetails: !prev.showDetails }))}>
          <Text style={s.detailToggleTxt}>{showDetails ? 'Hide' : 'Show'} technical details</Text>
        </TouchableOpacity>

        {showDetails ? (
          <ScrollView style={s.detailBox}>
            <Text style={s.detailTitle}>{error.name}: {error.message}</Text>
            <Text style={s.detailStack}>{error.stack}</Text>
          </ScrollView>
        ) : null}
      </View>
    );
  }
}

const s = StyleSheet.create({
  full:          { flex: 1, backgroundColor: '#0F172A', padding: 24, paddingTop: 80, alignItems: 'center' },
  iconRow:       { marginBottom: 16 },
  bigIcon:       { fontSize: 52 },
  heading:       { fontSize: 22, fontWeight: '800', color: '#F1F5F9', marginBottom: 10, textAlign: 'center' },
  sub:           { fontSize: 14, color: '#94A3B8', textAlign: 'center', lineHeight: 22, marginBottom: 32, maxWidth: 320 },

  btnRow:        { flexDirection: 'row', gap: 12, marginBottom: 12 },
  btnPrimary:    { flex: 1, backgroundColor: '#3B82F6', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnPrimaryTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnSecondary:  { flex: 1, backgroundColor: '#1E293B', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#334155' },
  btnSecondaryTxt:{ color: '#CBD5E1', fontWeight: '600', fontSize: 15 },

  btnAlt:        { backgroundColor: '#1E293B', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24, alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#334155' },
  btnAltTxt:     { color: '#94A3B8', fontSize: 13, fontWeight: '600' },

  detailToggle:  { marginTop: 16 },
  detailToggleTxt:{ color: '#475569', fontSize: 12 },
  detailBox:     { marginTop: 10, backgroundColor: '#1E293B', borderRadius: 10, padding: 12, maxHeight: 200, width: '100%' },
  detailTitle:   { color: '#F87171', fontSize: 12, fontWeight: '600', marginBottom: 6 },
  detailStack:   { color: '#94A3B8', fontSize: 10, fontFamily: 'monospace' },

  // Inline variant
  inlineBox:     { backgroundColor: '#FEF2F2', borderRadius: 10, padding: 14, margin: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#FCA5A5' },
  inlineIcon:    { fontSize: 18 },
  inlineMsg:     { flex: 1, fontSize: 13, color: '#7F1D1D' },
  inlineRetry:   { fontSize: 13, color: '#DC2626', fontWeight: '700' },
});
