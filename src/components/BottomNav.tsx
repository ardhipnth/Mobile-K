import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/utils/appTheme';

export type TabKey = 'beranda' | 'kategori' | 'jual' | 'chat' | 'profil';

interface BottomNavProps {
  activeTab?: TabKey;
  onTabPress?: (tab: TabKey) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab = 'beranda',
  onTabPress,
}) => {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.navBar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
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

      {/* 2. Kategori */}
      <Pressable
        style={styles.tabItem}
        onPress={() => onTabPress?.('kategori')}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'kategori' }}
        accessibilityLabel="Tab Kategori"
        accessibilityHint="Buka daftar kategori per fakultas"
      >
        <Ionicons
          name={activeTab === 'kategori' ? 'grid' : 'grid-outline'}
          size={22}
          color={activeTab === 'kategori' ? colors.accentText : colors.textMuted}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: colors.textMuted },
            activeTab === 'kategori' && [styles.tabLabelActive, { color: colors.accentText }],
          ]}
        >
          Kategori
        </Text>
      </Pressable>

      {/* 3. Jual (Center Prominent Button) */}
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
        <Text style={[styles.sellLabel, { color: colors.accentText }]}>Jual</Text>
      </Pressable>

      {/* 4. Chat */}
      <Pressable
        style={styles.tabItem}
        onPress={() => onTabPress?.('chat')}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'chat' }}
        accessibilityLabel="Tab Chat, ada pesan belum dibaca"
        accessibilityHint="Buka pesan dan obrolan dengan mahasiswa lain"
      >
        <View style={styles.iconWithBadge} importantForAccessibility="no">
          <Ionicons
            name={activeTab === 'chat' ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline'}
            size={22}
            color={activeTab === 'chat' ? colors.accentText : colors.textMuted}
            importantForAccessibility="no"
          />
          <View style={styles.unreadDot} importantForAccessibility="no" />
        </View>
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

      {/* 5. Profil */}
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
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 6,
    paddingHorizontal: 8,
    minHeight: 60,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 44, // Minimum tap target
    paddingVertical: 4,
  },
  tabItemSell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 44,
  },
  sellButtonBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0F766E', // Kontras tinggi, teal modern
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -14,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 4,
  },
  sellLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 3,
  },
  tabLabelActive: {
    color: '#0F766E',
    fontWeight: '700',
  },
  iconWithBadge: {
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
});

export default BottomNav;
