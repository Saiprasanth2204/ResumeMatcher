import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../context/AuthContext';
import * as api from '../api';

export default function AppFlowScreen({
  onReportGenerated,
}: {
  onReportGenerated: (reportId: number) => void;
}) {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const [resumeText, setResumeText] = useState('');
  const [jd, setJd] = useState('');
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [subscription, setSubscription] = useState<{
    plan_type: string;
    reports_used: number;
    reports_limit: number;
  } | null>(null);

  const loadSubscription = () => {
    api.getSubscription().then(setSubscription);
  };

  useEffect(() => {
    loadSubscription();
  }, []);

  const pickFile = async () => {
    setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      setUploading(true);
      const { resume_text } = await api.uploadResume(file.uri, file.name || 'resume.pdf');
      setResumeText(resume_text);
      loadSubscription();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleGenerate = async () => {
    if (!resumeText.trim()) {
      setError('Upload a resume or paste resume text first.');
      return;
    }
    if (!jd.trim()) {
      setError('Paste the job description.');
      return;
    }
    setError('');
    setGenerating(true);
    try {
      const report = await api.generateReport(jd, resumeText);
      onReportGenerated(report.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report generation failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.logo}>ResumeMatcher</Text>
        <View style={styles.headerRight}>
          {subscription ? (
            <Text style={styles.usage}>
              {subscription.reports_used}/{subscription.reports_limit}
            </Text>
          ) : null}
          <Text style={styles.email} numberOfLines={1}>{user?.email}</Text>
          <TouchableOpacity
            onPress={async () => {
              await logout();
              (navigation as any).reset({ index: 0, routes: [{ name: 'Login' as never }] });
            }}
          >
            <Text style={styles.logout}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.h1}>Optimize your resume for a job</Text>
        <Text style={styles.h2}>Upload resume, paste JD, get a tailored report.</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Resume</Text>
          <TouchableOpacity
            style={[styles.uploadBtn, uploading && styles.uploadBtnDisabled]}
            onPress={pickFile}
            disabled={uploading}
          >
            <Text style={styles.uploadBtnText}>
              {uploading ? 'Uploading…' : 'Upload PDF (max 3MB)'}
            </Text>
          </TouchableOpacity>
          <TextInput
            style={styles.textArea}
            value={resumeText}
            onChangeText={setResumeText}
            placeholder="Or paste resume text here…"
            placeholderTextColor="#94a3b8"
            multiline
            numberOfLines={6}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Job description</Text>
          <TextInput
            style={[styles.textArea, styles.textAreaLarge]}
            value={jd}
            onChangeText={setJd}
            placeholder="Paste the full job description (max 6000 chars)…"
            placeholderTextColor="#94a3b8"
            multiline
            maxLength={6000}
          />
          <Text style={styles.charCount}>{jd.length} / 6000</Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[
            styles.generateBtn,
            (generating || !resumeText.trim() || !jd.trim()) && styles.generateBtnDisabled,
          ]}
          onPress={handleGenerate}
          disabled={generating || !resumeText.trim() || !jd.trim()}
        >
          {generating ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.generateBtnText}>Generate optimization report</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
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
  logo: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  usage: { fontSize: 12, color: '#64748b' },
  email: { fontSize: 12, color: '#64748b', maxWidth: 120 },
  logout: { fontSize: 12, color: '#64748b' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  h1: { fontSize: 22, fontWeight: '600', color: '#0f172a', marginBottom: 4 },
  h2: { fontSize: 14, color: '#64748b', marginBottom: 24 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#334155', marginBottom: 12 },
  uploadBtn: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnText: { color: '#334155', textAlign: 'center', fontWeight: '500' },
  textArea: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    backgroundColor: '#f8fafc',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  textAreaLarge: { minHeight: 160 },
  charCount: { fontSize: 12, color: '#94a3b8', marginTop: 4 },
  error: {
    fontSize: 14,
    color: '#dc2626',
    backgroundColor: '#fef2f2',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  generateBtn: {
    backgroundColor: '#0d9488',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  generateBtnDisabled: { opacity: 0.6 },
  generateBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
