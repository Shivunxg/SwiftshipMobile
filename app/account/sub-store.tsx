import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Linking, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { useOrders } from '../../hooks/useOrders';

// Only platforms available in the SwiftShip webapp
const PLATFORMS: Record<string, { name: string; color: string; icon: string; desc: string }> = {
  SHOPIFY:     { name: 'Shopify',     color: '#96BF48', icon: '🛍️', desc: 'Auto-sync orders from your Shopify store' },
  WOOCOMMERCE: { name: 'WooCommerce', color: '#7F54B3', icon: '🛒', desc: 'Connect your WordPress WooCommerce store' },
  WIX:         { name: 'Wix',         color: '#0C6EFC', icon: '🌐', desc: 'Sync orders from your Wix eCommerce store' },
  AMAZON:      { name: 'Amazon',      color: '#FF9900', icon: '📦', desc: 'Fulfil Amazon marketplace orders via SwiftShip' },
  MEESHO:      { name: 'Meesho',      color: '#9B59B6', icon: '👗', desc: 'Sync Meesho supplier orders automatically' },
};

// Infer channel key from channelCode or orderNumber prefix
function detectChannelKey(channelCode: string | null, orderNumber: string): string | null {
  const src = (channelCode ?? orderNumber ?? '').toUpperCase();
  if (src.includes('WIX'))         return 'WIX';
  if (src.includes('SHOPIFY'))     return 'SHOPIFY';
  if (src.includes('WOO'))         return 'WOOCOMMERCE';
  if (src.includes('AMAZON') || src.startsWith('AMZN') || src.startsWith('AMZ-')) return 'AMAZON';
  if (src.includes('MEESHO'))      return 'MEESHO';
  return null;
}

function useDetectedChannels() {
  const { data: orders, isLoading } = useOrders();
  if (!orders) return { channels: [], orderCounts: {}, isLoading };

  // Count how many orders came from each channel
  const orderCounts: Record<string, number> = {};
  for (const o of orders) {
    const key = detectChannelKey(o.channelCode, o.orderNumber);
    if (key) orderCounts[key] = (orderCounts[key] ?? 0) + 1;
  }

  const channels = Object.keys(orderCounts).filter(k => PLATFORMS[k]);
  return { channels, orderCounts, isLoading };
}

function ConnectedCard({ platformKey, orderCount }: { platformKey: string; orderCount: number }) {
  const p = PLATFORMS[platformKey];
  return (
    <View style={s.channelCard}>
      <View style={[s.channelIcon, { backgroundColor: p.color + '22' }]}>
        <Text style={{ fontSize: 24 }}>{p.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={s.channelTop}>
          <Text style={s.channelName}>{p.name}</Text>
          <View style={s.liveBadge}>
            <Text style={s.liveTxt}>● Live</Text>
          </View>
        </View>
        <Text style={s.channelDesc}>{p.desc}</Text>
        <Text style={s.orderCount}>{orderCount} order{orderCount !== 1 ? 's' : ''} synced</Text>
      </View>
    </View>
  );
}

function PlatformTile({ platformKey, onConnect }: { platformKey: string; onConnect: () => void }) {
  const p = PLATFORMS[platformKey];
  return (
    <TouchableOpacity style={s.platformTile} onPress={onConnect} activeOpacity={0.75}>
      <View style={[s.platformIcon, { backgroundColor: p.color + '22' }]}>
        <Text style={{ fontSize: 22 }}>{p.icon}</Text>
      </View>
      <Text style={s.platformName}>{p.name}</Text>
      <Text style={s.platformCta}>Connect →</Text>
    </TouchableOpacity>
  );
}

export default function ChannelIntegrationsScreen() {
  const { channels: connectedKeys, orderCounts, isLoading } = useDetectedChannels();

  const unconnectedKeys = Object.keys(PLATFORMS).filter(k => !connectedKeys.includes(k));

  function handleConnect(key: string) {
    const p = PLATFORMS[key];
    Alert.alert(
      `Connect ${p.name}`,
      `You'll be taken to the web dashboard to complete the ${p.name} integration.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Dashboard', onPress: () => Linking.openURL(`https://app.swiftship.sendit.co.in/channels/connect/${key.toLowerCase()}`) },
      ]
    );
  }

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={s.headerSection}>
          <Text style={s.headerTitle}>Sales Channels</Text>
          <Text style={s.headerSub}>Connect your storefronts. Orders sync automatically to SwiftShip.</Text>
        </View>

        {/* Connected channels detected from live order data */}
        {isLoading ? (
          <ActivityIndicator color={Colors.accent} style={{ marginVertical: 32 }} />
        ) : connectedKeys.length > 0 ? (
          <View style={s.section}>
            <Text style={s.sectionLabel}>Connected ({connectedKeys.length})</Text>
            {connectedKeys.map(key => (
              <ConnectedCard key={key} platformKey={key} orderCount={orderCounts[key] ?? 0} />
            ))}
          </View>
        ) : (
          <View style={s.emptyBox}>
            <Text style={{ fontSize: 32, marginBottom: 10 }}>🔗</Text>
            <Text style={s.emptyTitle}>No channels detected</Text>
            <Text style={s.emptySub}>Connect a storefront below, or start sending orders through a connected platform.</Text>
          </View>
        )}

        {/* Available platforms to connect */}
        {unconnectedKeys.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionLabel}>Available Integrations</Text>
            <View style={s.platformGrid}>
              {unconnectedKeys.map(key => (
                <PlatformTile key={key} platformKey={key} onConnect={() => handleConnect(key)} />
              ))}
            </View>
          </View>
        )}

        {/* How it works */}
        <View style={s.infoCard}>
          <Text style={s.infoTitle}>How it works</Text>
          {[
            ['🔑', 'Connect your store with API key or OAuth'],
            ['🔄', 'Orders sync every 5 minutes automatically'],
            ['📦', 'Assign couriers and generate labels in-app'],
            ['📊', 'Track shipments and manage returns centrally'],
          ].map(([icon, text]) => (
            <View key={text as string} style={s.infoRow}>
              <Text style={{ fontSize: 16 }}>{icon}</Text>
              <Text style={s.infoTxt}>{text as string}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: Colors.bg },
  headerSection: { padding: 16, paddingBottom: 8 },
  headerTitle:   { fontSize: 20, fontWeight: '800', color: Colors.fg, marginBottom: 4 },
  headerSub:     { fontSize: 13, color: Colors.fg2, lineHeight: 19 },

  section:       { marginHorizontal: 16, marginTop: 16 },
  sectionLabel:  { fontSize: 11, fontWeight: '700', color: Colors.fg2, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 10 },

  channelCard:   { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 14, padding: 13, marginBottom: 10, borderWidth: 1, borderColor: Colors.border, gap: 12, alignItems: 'flex-start' },
  channelIcon:   { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  channelTop:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  channelName:   { fontSize: 14, fontWeight: '700', color: Colors.fg },
  channelDesc:   { fontSize: 11, color: Colors.fg2, marginBottom: 4, lineHeight: 16 },
  orderCount:    { fontSize: 11, color: Colors.fg3 },
  liveBadge:     { backgroundColor: Colors.successDim ?? '#dcfce7', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  liveTxt:       { fontSize: 10, fontWeight: '700', color: Colors.success },

  emptyBox:      { margin: 16, backgroundColor: Colors.surface, borderRadius: 16, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  emptyTitle:    { fontSize: 15, fontWeight: '700', color: Colors.fg, marginBottom: 6, textAlign: 'center' },
  emptySub:      { fontSize: 12, color: Colors.fg2, textAlign: 'center', lineHeight: 18 },

  platformGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  platformTile:  { width: '30%', flexGrow: 1, backgroundColor: Colors.surface, borderRadius: 14, padding: 13, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  platformIcon:  { width: 44, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  platformName:  { fontSize: 11, fontWeight: '700', color: Colors.fg, marginBottom: 3, textAlign: 'center' },
  platformCta:   { fontSize: 10, color: Colors.accent, fontWeight: '600' },

  infoCard:      { margin: 16, marginTop: 16, backgroundColor: Colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  infoTitle:     { fontSize: 12, fontWeight: '700', color: Colors.fg2, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 12 },
  infoRow:       { flexDirection: 'row', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  infoTxt:       { fontSize: 13, color: Colors.fg, flex: 1, lineHeight: 18 },
});
