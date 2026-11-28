import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Linking, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Colors } from '../../constants/colors';
import { api } from '../../lib/api';

interface Channel {
  id: number;
  platform: string;
  storeName: string;
  storeUrl?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  ordersSync: number;
  lastSync?: string;
}

function useChannels() {
  return useQuery<Channel[]>({
    queryKey: ['channels'],
    queryFn: () =>
      api.get('/api/channels').then(r => {
        const list = Array.isArray(r.data) ? r.data : r.data?.content ?? r.data?.data ?? [];
        return list as Channel[];
      }),
    staleTime: 60_000,
  });
}

const PLATFORM_META: Record<string, { color: string; icon: string; desc: string }> = {
  SHOPIFY:     { color: '#96BF48', icon: '🛍️', desc: 'Auto-sync orders from your Shopify store' },
  WOOCOMMERCE: { color: '#7F54B3', icon: '🛒', desc: 'Connect your WordPress WooCommerce store' },
  WIX:         { color: '#0C6EFC', icon: '🌐', desc: 'Sync orders from your Wix eCommerce store' },
  AMAZON:      { color: '#FF9900', icon: '📦', desc: 'Fulfil Amazon marketplace orders via SwiftShip' },
  FLIPKART:    { color: '#2874F0', icon: '🏪', desc: 'Manage Flipkart seller orders & shipments' },
  MEESHO:      { color: '#9B59B6', icon: '👗', desc: 'Sync Meesho supplier orders automatically' },
  UNICOMMERCE: { color: '#E84855', icon: '🔄', desc: 'OMS integration via Unicommerce' },
  MANUAL:      { color: Colors.accent, icon: '📋', desc: 'Manually uploaded orders via CSV / API' },
};

function getMetaForPlatform(platform: string) {
  const key = Object.keys(PLATFORM_META).find(k => platform.toUpperCase().includes(k)) ?? 'MANUAL';
  return PLATFORM_META[key];
}

const AVAILABLE_PLATFORMS = [
  { key: 'SHOPIFY',     name: 'Shopify' },
  { key: 'WOOCOMMERCE', name: 'WooCommerce' },
  { key: 'WIX',         name: 'Wix' },
  { key: 'AMAZON',      name: 'Amazon Seller' },
  { key: 'FLIPKART',    name: 'Flipkart' },
  { key: 'MEESHO',      name: 'Meesho' },
  { key: 'UNICOMMERCE', name: 'Unicommerce OMS' },
];

function ChannelCard({ channel }: { channel: Channel }) {
  const meta = getMetaForPlatform(channel.platform);
  const statusColor = channel.status === 'ACTIVE' ? Colors.success : channel.status === 'PENDING' ? Colors.warning : Colors.fg3;

  return (
    <View style={s.channelCard}>
      <View style={[s.channelIcon, { backgroundColor: meta.color + '20' }]}>
        <Text style={{ fontSize: 24 }}>{meta.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={s.channelTop}>
          <Text style={s.channelName}>{channel.storeName || channel.platform}</Text>
          <View style={[s.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[s.statusTxt, { color: statusColor }]}>
              {channel.status === 'ACTIVE' ? '● Live' : channel.status === 'PENDING' ? '◐ Pending' : '○ Inactive'}
            </Text>
          </View>
        </View>
        {channel.storeUrl ? (
          <Text style={s.channelUrl} numberOfLines={1}>{channel.storeUrl}</Text>
        ) : null}
        <View style={s.channelStats}>
          <Text style={s.channelStatTxt}>{channel.ordersSync ?? 0} orders synced</Text>
          {channel.lastSync ? (
            <Text style={s.channelStatTxt}>· Last sync: {new Date(channel.lastSync).toLocaleDateString()}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function PlatformTile({ name, icon, color, onConnect }: {
  name: string; icon: string; color: string; onConnect: () => void;
}) {
  return (
    <TouchableOpacity style={s.platformTile} onPress={onConnect} activeOpacity={0.75}>
      <View style={[s.platformIcon, { backgroundColor: color + '20' }]}>
        <Text style={{ fontSize: 22 }}>{icon}</Text>
      </View>
      <Text style={s.platformName}>{name}</Text>
      <Text style={s.platformCta}>Connect →</Text>
    </TouchableOpacity>
  );
}

export default function ChannelIntegrationsScreen() {
  const { data: channels, isLoading, refetch } = useChannels();
  const handleConnect = (platformKey: string, platformName: string) => {
    Alert.alert(
      `Connect ${platformName}`,
      `You'll be redirected to the web dashboard to complete the ${platformName} integration setup.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Dashboard',
          onPress: () => Linking.openURL(`https://app.swiftship.sendit.co.in/channels/connect/${platformKey.toLowerCase()}`),
        },
      ]
    );
  };

  const connectedKeys = new Set((channels ?? []).map(c => c.platform.toUpperCase()));

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={s.headerSection}>
          <Text style={s.headerTitle}>Sales Channels & OMS</Text>
          <Text style={s.headerSub}>Connect your storefronts. Orders sync automatically to SwiftShip.</Text>
        </View>

        {/* Connected channels */}
        {isLoading ? (
          <ActivityIndicator color={Colors.accent} style={{ marginVertical: 32 }} />
        ) : channels && channels.length > 0 ? (
          <View style={s.section}>
            <Text style={s.sectionLabel}>Connected Channels</Text>
            {channels.map(ch => (
              <ChannelCard key={ch.id} channel={ch} />
            ))}
          </View>
        ) : (
          <View style={s.emptyBox}>
            <Text style={{ fontSize: 32, marginBottom: 10 }}>🔗</Text>
            <Text style={s.emptyTitle}>No channels connected yet</Text>
            <Text style={s.emptySub}>Connect a storefront below to start syncing orders automatically.</Text>
          </View>
        )}

        {/* Available platforms */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>Available Integrations</Text>
          <View style={s.platformGrid}>
            {AVAILABLE_PLATFORMS.map(p => {
              const meta = PLATFORM_META[p.key];
              return (
                <PlatformTile
                  key={p.key}
                  name={p.name}
                  icon={meta.icon}
                  color={meta.color}
                  onConnect={() => handleConnect(p.key, p.name)}
                />
              );
            })}
          </View>
        </View>

        {/* Info card */}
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

  channelCard:   { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 14, padding: 13, marginBottom: 10, borderWidth: 1, borderColor: Colors.border, gap: 12, alignItems: 'center' },
  channelIcon:   { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  channelTop:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  channelName:   { fontSize: 14, fontWeight: '700', color: Colors.fg },
  channelUrl:    { fontSize: 11, color: Colors.fg3, marginBottom: 4 },
  channelStats:  { flexDirection: 'row', gap: 4 },
  channelStatTxt:{ fontSize: 11, color: Colors.fg2 },
  statusBadge:   { borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  statusTxt:     { fontSize: 10, fontWeight: '700' },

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
