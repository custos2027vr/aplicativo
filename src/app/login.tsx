import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppState } from '@/context/app-state';

export default function LoginScreen() {
  const { session, currentUser, companyLogoUrl, companyName, syncError, login, logout } =
    useAppState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Informe e-mail e senha.');
      return;
    }
    setBusy(true);
    setError(null);
    const res = await login(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Falha ao entrar.');
      return;
    }
    if (res.isTotem) {
      router.replace('/totem');
      return;
    }
    router.replace('/');
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView contentContainerClassName="px-5 py-8 gap-6 max-w-md w-full self-center">
        <View className="gap-1.5">
          {companyLogoUrl ? (
            <Image
              source={{ uri: companyLogoUrl }}
              style={{ width: 52, height: 52, borderRadius: 12, marginBottom: 4, backgroundColor: '#f8fafc' }}
              contentFit="contain"
            />
          ) : null}
          <Text className="text-xs font-bold uppercase tracking-widest text-brand-600">
            {companyName ?? 'Custos • Acesso'}
          </Text>
          <Text className="text-3xl font-black text-slate-900">Entrar</Text>
          <Text className="text-sm text-slate-600">
            Use o e-mail e a senha cadastrados na sua empresa para sincronizar os apontamentos.
          </Text>
        </View>

        <View className="gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-5">
          <View className="gap-1">
            <Text className="text-xs font-bold uppercase text-slate-600">E-mail</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="operador@suaempresa.com.br"
              placeholderTextColor="#94a3b8"
              className="min-h-[56px] rounded-2xl border border-slate-300 bg-white px-4 text-base font-semibold text-slate-900"
            />
          </View>

          <View className="gap-1">
            <Text className="text-xs font-bold uppercase text-slate-600">Senha</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor="#94a3b8"
              className="min-h-[56px] rounded-2xl border border-slate-300 bg-white px-4 text-base font-semibold text-slate-900"
            />
          </View>

          {error || syncError ? (
            <Text className="text-center text-sm font-bold text-rose-600">
              {error ?? syncError}
            </Text>
          ) : null}

          <Pressable
            onPress={() => void handleLogin()}
            disabled={busy}
            className="mt-1 min-h-[58px] items-center justify-center rounded-2xl bg-brand-600 active:opacity-80">
            <Text className="text-lg font-extrabold text-white">
              {busy ? 'Entrando...' : 'Entrar'}
            </Text>
          </Pressable>
        </View>

        {session ? (
          <View className="gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <Text className="text-xs font-bold uppercase text-emerald-700">
              Sessão ativa
            </Text>
            <Text className="text-sm font-bold text-slate-900">
              {currentUser?.nome ?? session.user.email}
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => router.back()}
                className="min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white">
                <Text className="text-sm font-bold text-slate-700">Voltar</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleLogout()}
                className="min-h-[48px] flex-1 items-center justify-center rounded-xl bg-rose-600">
                <Text className="text-sm font-bold text-white">Sair</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
