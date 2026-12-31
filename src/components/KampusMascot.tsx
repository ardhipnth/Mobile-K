/**
 * KampusMascot.tsx — Maskot tas belanja kuning-oranye tersenyum bertopi toga biru
 * dengan aksen kilauan/sparkle kecil (flat illustration ceria).
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface KampusMascotProps {
  size?: number;
}

export const KampusMascot: React.FC<KampusMascotProps> = ({ size = 76 }) => {
  const scale = size / 76;

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          transform: [{ scale }],
        },
      ]}
      importantForAccessibility="no"
      accessibilityElementsHidden
    >
      {/* Aksen kilauan / sparkle ceria */}
      <Ionicons
        name="sparkles"
        size={14}
        color="#FBBF24"
        style={styles.sparkleTopLeft}
      />
      <View style={styles.sparkleDotRight} />

      {/* Topi Toga Biru */}
      <View style={styles.togaContainer}>
        <View style={styles.togaBoard} />
        <View style={styles.togaCap} />
        <View style={styles.togaTassel} />
      </View>

      {/* Badan Tas Belanja Kuning-Oranye */}
      <View style={styles.bagBody}>
        {/* Pegangan tas */}
        <View style={styles.bagHandle} />

        {/* Wajah tersenyum */}
        <View style={styles.faceRow}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>
        <View style={styles.smile} />
        {/* Pipi merah muda lembut */}
        <View style={styles.cheekLeft} />
        <View style={styles.cheekRight} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sparkleTopLeft: {
    position: 'absolute',
    top: 2,
    left: 2,
  },
  sparkleDotRight: {
    position: 'absolute',
    top: 14,
    right: 4,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#60A5FA',
  },
  togaContainer: {
    alignItems: 'center',
    zIndex: 3,
    marginBottom: -4,
  },
  togaBoard: {
    width: 44,
    height: 11,
    backgroundColor: '#1D4ED8',
    borderRadius: 3,
    transform: [{ rotate: '-6deg' }],
    borderWidth: 1.5,
    borderColor: '#1E3A8A',
  },
  togaCap: {
    width: 24,
    height: 8,
    backgroundColor: '#2563EB',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    marginTop: -2,
  },
  togaTassel: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: '#F59E0B',
  },
  bagBody: {
    width: 48,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FBBF24',
    borderWidth: 2,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  bagHandle: {
    position: 'absolute',
    top: -6,
    width: 18,
    height: 9,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
    borderWidth: 2.5,
    borderBottomWidth: 0,
    borderColor: '#B45309',
  },
  faceRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  eye: {
    width: 5,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0F172A',
  },
  smile: {
    width: 14,
    height: 7,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: '#0F172A',
    marginTop: 3,
  },
  cheekLeft: {
    position: 'absolute',
    left: 6,
    bottom: 11,
    width: 6,
    height: 4,
    borderRadius: 3,
    backgroundColor: '#FB7185',
    opacity: 0.65,
  },
  cheekRight: {
    position: 'absolute',
    right: 6,
    bottom: 11,
    width: 6,
    height: 4,
    borderRadius: 3,
    backgroundColor: '#FB7185',
    opacity: 0.65,
  },
});

export default KampusMascot;
