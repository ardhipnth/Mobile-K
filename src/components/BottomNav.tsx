import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/utils/appTheme';

export type TabKey = 'beranda' | 'jual' | 'chat' | 'profil';

interface BottomNavProps {
  activeTab?: TabKey;
  onTabPress?: (tab: TabKey) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab = 'beranda',
  onTabPress,
}) => {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.navBar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
      accessibilityRole="tablist"
      accessibilityLabel="Navigasi Bawah KampusMarket"
    >
      {/* 1. Beranda */}
      <Pressable
        style={styles.tabItem}
        onPress={() => onTabPress?.('beranda')}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'beranda' }}
        accessibilityLabel="Tab Beranda"
        accessibilityHint="Navigasi ke halaman beranda utama"
      >
        <Ionicons
          name={activeTab === 'beranda' ? 'home' : 'home-outline'}
          size={22}
          color={activeTab === 'beranda' ? colors.accentText : colors.textMuted}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: colors.textMuted },
            activeTab === 'beranda' && [styles.tabLabelActive, { color: colors.accentText }],
          ]}
        >
          Beranda
        </Text>
      </Pressable>

      {/* Jual (Center Prominent Button) */}
      <Pressable
        style={styles.tabItemSell}
        onPress={() => onTabPress?.('jual')}
        accessibilityRole="button"
        accessibilityLabel="Tombol Jual Barang"
        accessibilityHint="Buka formulir pasang iklan barang bekas Anda"
      >
        <View
          style={[
            styles.sellButtonBadge,
            { backgroundColor: colors.accent, shadowColor: colors.accent },
          ]}
        >
          <Ionicons name="add" size={26} color="#FFFFFF" />
        </View>
        <Text
          style={[
            styles.sellLabel,
            { color: activeTab === 'jual' ? colors.accentText : colors.textMuted },
          ]}
        >
          Jual
        </Text>
      </Pressable>

      {/* Chat */}
      <Pressable
        style={styles.tabItem}
        onPress={() => onTabPress?.('chat')}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'chat' }}
        accessibilityLabel="Tab Chat"
        accessibilityHint="Buka pesan dan obrolan dengan mahasiswa lain"
      >
        <Ionicons
          name={activeTab === 'chat' ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline'}
          size={22}
          color={activeTab === 'chat' ? colors.accentText : colors.textMuted}
          importantForAccessibility="no"
        />
        <Text
          style={[
            styles.tabLabel,
            { color: colors.textMuted },
            activeTab === 'chat' && [styles.tabLabelActive, { color: colors.accentText }],
          ]}
          importantForAccessibility="no"
        >
          Chat
        </Text>
      </Pressable>

      {/* Profil */}
      <Pressable
        style={styles.tabItem}
        onPress={() => onTabPress?.('profil')}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'profil' }}
        accessibilityLabel="Tab Profil"
        accessibilityHint="Buka profil mahasiswa dan status verifikasi NIM"
      >
        <Ionicons
          name={activeTab === 'profil' ? 'person' : 'person-outline'}
          size={22}
          color={activeTab === 'profil' ? colors.accentText : colors.textMuted}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: colors.textMuted },
            activeTab === 'profil' && [styles.tabLabelActive, { color: colors.accentText }],
          ]}
        >
          Profil
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  navBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    paddingBottom: 6,
    paddingHorizontal: 10,
    minHeight: 68,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    minWidth: 44, // Minimum tap target
    paddingVertical: 5,
  },
  tabItemSell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    minWidth: 44,
    paddingVertical: 3,
  },
  sellButtonBadge: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -14,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
  },
  sellLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  tabLabelActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
});

export default BottomNav;
