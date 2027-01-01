import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { X } from 'lucide-react-native';
import type { ThemeTokens } from '../constants';
import { styles } from '../styles';

export function HowToUseModal({
  visible,
  ui,
  onClose,
}: {
  visible: boolean;
  ui: ThemeTokens;
  onClose: () => void;
}) {
  const sections = [
    {
      title: '1. मंडी भाव व इकाई (Qtl / kg)',
      body: 'अपना राज्य, ज़िला, तारीख और उप-मंडी चुनें। ₹ / Qtl या ₹ / kg बटन से दर बदलें (1 Qtl = 100 kg)। किसी भी फ़सल पर तौल करें → दबाकर सीधे तौल हिसाब में जाएँ।',
    },
    {
      title: '2. भाव तुलना',
      body: 'एक ही फ़सल व किस्म का भाव अलग-अलग ज़िलों व उप-मंडियों में एक साथ तुलना करें और भाड़ा काटकर शुद्ध हाथ में रकम देखें।',
    },
    {
      title: '3. तौल हिसाब (बोरा / बरदाना / आढ़त)',
      body: 'सकल वज़न में से बोरा संख्या × प्रति बोरा बरदाना घटाकर शुद्ध तौल निकलती है। आढ़त (%) व भाड़ा जोड़कर हिसाब कॉपी करें।',
    },
    {
      title: '4. गल्ला हिसाब व ऑफ़लाइन मोड',
      body: 'शुरुआती गल्ला + आवक − खर्च से अनुमानित गल्ला और गिनी गई रोकड़ का अंतर तुरंत दिखता है।',
    },
    {
      title: '5. किसान हेल्पलाइन व मंडी सहायता',
      body: 'किसान कॉल सेंटर: 1800-180-1551 (निःशुल्क) • मंडी बोली समय: सुबह 7:00 – 11:30 AM व दोपहर सत्र।',
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.modalCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: ui.softBorder }]}>
            <View>
              <Text style={[styles.modalTitle, { color: ui.textPrimary }]}>
                कैसे इस्तेमाल करें? (मदद गाइड)
              </Text>
              <Text style={[styles.modalSub, { color: ui.textMuted }]}>
                मंडी भाव, तुलना, तौल और गल्ला हिसाब की सरल जानकारी
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: ui.softSurface }]}>
              <X size={16} color={ui.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} contentContainerStyle={styles.gap8}>
            {sections.map((s) => (
              <View
                key={s.title}
                style={[styles.helpBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
              >
                <Text style={[styles.helpTitle, { color: ui.accentPrice }]}>{s.title}</Text>
                <Text style={[styles.helpBody, { color: ui.textSecondary }]}>{s.body}</Text>
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity onPress={onClose} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>समझ गया, ऐप पर लौटें</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
