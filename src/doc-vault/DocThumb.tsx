import React from 'react';
import { Image, ImageStyle, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FileText, ShieldCheck } from 'lucide-react-native';
import { maskReference } from './shelves';
import type { VaultDoc } from './types';

interface DocThumbProps {
  doc: VaultDoc;
  masked: boolean;
  style?: StyleProp<ImageStyle>;
  blurRadius?: number;
  resizeMode?: 'cover' | 'contain';
}

export function DocThumb({ doc, masked, style, blurRadius = 12, resizeMode = 'cover' }: DocThumbProps) {
  const isPdf = doc.mimeType === 'application/pdf' || doc.docType === 'PDF';
  if (doc.uri && !isPdf) {
    return (
      <Image
        source={{ uri: doc.uri }}
        style={[styles.image, style]}
        blurRadius={masked ? blurRadius : 0}
        resizeMode={resizeMode}
      />
    );
  }

  const accent = doc.accent || '#2563eb';
  return (
    <LinearGradient
      colors={[accent, '#0f172a']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.demoCard, style as StyleProp<ViewStyle>]}
    >
      {isPdf ? <FileText size={26} color="#ffffff" /> : <ShieldCheck size={26} color="#ffffff" />}
      <Text style={styles.demoType} numberOfLines={1}>{doc.docType.toUpperCase()}</Text>
      <Text style={styles.demoTitle} numberOfLines={2}>{doc.title}</Text>
      <View style={styles.demoRefPill}>
        <Text style={styles.demoRef} numberOfLines={1}>{maskReference(doc.reference, !masked)}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: '#0f172a' },
  demoCard: { alignItems: 'center', justifyContent: 'center', padding: 8, overflow: 'hidden' },
  demoType: { color: 'rgba(255,255,255,0.85)', fontSize: 8, fontWeight: '800', letterSpacing: 0.8, marginTop: 5 },
  demoTitle: { color: '#ffffff', fontSize: 10, fontWeight: '700', textAlign: 'center', marginTop: 2 },
  demoRefPill: { marginTop: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.18)' },
  demoRef: { color: '#ffffff', fontSize: 7.5, fontWeight: '600' },
});
