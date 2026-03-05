import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as api from '../api';

type ReportData = {
  match_score?: number;
  explanation?: string;
  missing_critical_skills?: string[];
  partial_match_skills?: string[];
  improved_bullets?: Array<{ original: string; improved: string; reason_for_change: string }>;
  tailored_summary?: string;
};

export default function ReportScreen({
  reportId,
  onBack,
}: {
  reportId: number;
  onBack: () => void;
}) {
  const [report, setReport] = useState<{
    id: number;
    match_score: number;
    report_data: ReportData | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getReport(reportId).then((r) => {
      setReport(r);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [reportId]);

  if (loading || !report) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0d9488" />
        <Text style={styles.loadingText}>Loading report…</Text>
      </View>
    );
  }

  const data = report.report_data || {};
  const score = report.match_score ?? data.match_score ?? 0;
  const scoreColor = score >= 70 ? '#059669' : score >= 50 ? '#d97706' : '#dc2626';

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.logo}>ResumeMatcher</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Match score</Text>
          <View style={styles.scoreRow}>
            <Text style={[styles.scoreNum, { color: scoreColor }]}>{Math.round(score)}</Text>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${Math.min(100, Math.max(0, score))}%` }]} />
            </View>
          </View>
          <Text style={styles.explanation}>{data.explanation || 'No explanation generated.'}</Text>
        </View>

        {(data.missing_critical_skills?.length ?? 0) > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Missing critical skills</Text>
            <View style={styles.tags}>
              {(data.missing_critical_skills || []).map((s) => (
                <View key={s} style={styles.tagRed}>
                  <Text style={styles.tagTextRed}>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {(data.partial_match_skills?.length ?? 0) > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Partial matches</Text>
            <View style={styles.tags}>
              {(data.partial_match_skills || []).map((s) => (
                <View key={s} style={styles.tagAmber}>
                  <Text style={styles.tagTextAmber}>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {(data.improved_bullets?.length ?? 0) > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Improved bullet suggestions</Text>
            {(data.improved_bullets || []).map((b, i) => (
              <View key={i} style={styles.bullet}>
                <Text style={styles.bulletOriginal}>{b.original}</Text>
                <Text style={styles.bulletImproved}>{b.improved}</Text>
                <Text style={styles.bulletReason}>{b.reason_for_change}</Text>
              </View>
            ))}
          </View>
        )}

        {data.tailored_summary ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Tailored professional summary</Text>
            <Text style={styles.summary}>{data.tailored_summary}</Text>
          </View>
        ) : null}

        <TouchableOpacity style={styles.againBtn} onPress={onBack}>
          <Text style={styles.againBtnText}>Create another report</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#64748b' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  back: { fontSize: 16, color: '#475569', fontWeight: '500' },
  logo: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#334155', marginBottom: 12 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  scoreNum: { fontSize: 40, fontWeight: '700' },
  barBg: { flex: 1, height: 8, backgroundColor: '#e2e8f0', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: '#0d9488', borderRadius: 4 },
  explanation: { fontSize: 14, color: '#64748b', lineHeight: 22 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagRed: { backgroundColor: '#fef2f2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  tagTextRed: { color: '#b91c1c', fontSize: 13, fontWeight: '500' },
  tagAmber: { backgroundColor: '#fffbeb', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  tagTextAmber: { color: '#b45309', fontSize: 13 },
  bullet: { marginBottom: 16, paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: '#99f6e4' },
  bulletOriginal: { fontSize: 13, color: '#94a3b8', textDecorationLine: 'line-through', marginBottom: 4 },
  bulletImproved: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 4 },
  bulletReason: { fontSize: 13, color: '#64748b' },
  summary: { fontSize: 14, color: '#334155', lineHeight: 22 },
  againBtn: {
    backgroundColor: '#0d9488',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  againBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
