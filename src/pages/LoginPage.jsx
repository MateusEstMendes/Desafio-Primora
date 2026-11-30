import React, { useState } from 'react';
import { Form, Input, Button, Alert, Typography } from 'antd';
import {
  MailOutlined,
  LockOutlined,
  MoonOutlined,
  SunOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import { toast } from 'sonner';
import {
  isSupabaseAuthDisponivel,
  entrarComEmailSenha,
  cadastrarComEmailSenha
} from '../services/supabaseAuth';
import '../components/componentsCSS/LoginPage.css';

export default function LoginPage({
  themeMode = 'light',
  onToggleTheme,
  onEnterDemo,
  onAuthenticated
}) {
  const [form] = Form.useForm();
  const [modo, setModo] = useState('login');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);

  const authDisponivel = isSupabaseAuthDisponivel();
  const logoSrc = themeMode === 'light' ? '/primora-logo.png' : '/primora-logo-white.png';

  const handleSubmit = async (values) => {
    if (!authDisponivel) {
      setErro('Serviço de autenticação indisponível no momento. Use o modo demonstração.');
      return;
    }
    setCarregando(true);
    setErro(null);
    setAviso(null);
    try {
      if (modo === 'login') {
        const sessao = await entrarComEmailSenha(values.email, values.password);
        toast.success('Login realizado com sucesso.');
        onAuthenticated?.(sessao);
      } else {
        const res = await cadastrarComEmailSenha(values.email, values.password);
        if (!res?.pendingConfirmation && res?.sessao) {
          toast.success('Conta criada com sucesso.');
          onAuthenticated?.(res.sessao);
        } else {
          setAviso('Conta criada! Verifique seu e-mail para confirmar o acesso.');
          setModo('login');
        }
      }
    } catch (err) {
      const msg = String(err?.message || '');
      if (/invalid login credentials/i.test(msg)) {
        setErro('E-mail ou senha inválidos.');
      } else if (/email not confirmed/i.test(msg)) {
        setErro('Confirme seu e-mail antes de entrar.');
      } else if (/user already registered/i.test(msg)) {
        setErro('Este e-mail já está cadastrado.');
      } else {
        setErro(msg || 'Não foi possível autenticar. Verifique suas credenciais.');
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="login-page">
      <aside className="login-brand-panel" aria-label="Apresentação Primora Painel Vetor">
        <div className="login-brand-top">
          <img src="/primora-logo-white.png" alt="Primora" className="login-brand-logo" />
          <span className="login-brand-tag">Distribuidora Vetor • Multi-Tenant</span>
        </div>

        <div className="login-brand-body">
          <h2>Inteligência Comercial e Saúde de Carteira</h2>
          <p>
            Acompanhe exposição ao risco proporcional, conversão do funil operacional e a jornada completa de contas B2B em tempo real.
          </p>
          <ul className="login-highlights">
            <li><CheckCircleOutlined /> <span>Visão Executiva consolidada e por regional</span></li>
            <li><CheckCircleOutlined /> <span>Ranking comparativo de criticidade e drivers</span></li>
            <li><CheckCircleOutlined /> <span>Jornada 360° com histórico e timeline por dia</span></li>
          </ul>
        </div>

        <div className="login-brand-footer">
          <span>Primora Soluções em TI • BFD</span>
        </div>
      </aside>

      <main className="login-form-panel">
        <h1 className="sr-only">
          {modo === 'login' ? 'Entrar na plataforma — Primora Painel Vetor' : 'Criar nova conta — Primora Painel Vetor'}
        </h1>
        <div className="login-top-actions">
          <button
            type="button"
            className="login-theme-btn"
            onClick={onToggleTheme}
            aria-label={themeMode === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
            title={themeMode === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
          >
            {themeMode === 'light' ? <MoonOutlined /> : <SunOutlined />}
          </button>
        </div>

        <div className="login-card">
          <div className="login-mobile-brand">
            <img src={logoSrc} alt="Primora" className="login-mobile-logo" />
          </div>

          <div className="login-card-head">
            <Typography.Title level={2} style={{ margin: '0 0 4px', fontSize: 24 }}>
              {modo === 'login' ? 'Entrar na plataforma' : 'Criar nova conta'}
            </Typography.Title>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {modo === 'login'
                ? 'Informe seu e-mail e senha para acessar o Painel Vetor.'
                : 'Cadastre suas credenciais para sincronizar seus dados na nuvem.'}
            </Typography.Text>
          </div>

          {erro && <Alert type="error" showIcon message={erro} style={{ marginBottom: 14 }} />}
          {aviso && <Alert type="info" showIcon message={aviso} style={{ marginBottom: 14 }} />}

          <Form form={form} layout="vertical" onFinish={handleSubmit}>
            <Form.Item
              name="email"
              label="E-mail"
              rules={[
                { required: true, message: 'Informe seu e-mail.' },
                { type: 'email', message: 'Informe um e-mail válido.' }
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined style={{ color: 'var(--text-muted)' }} />}
                placeholder="nome@empresa.com.br"
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Senha"
              rules={[
                { required: true, message: 'Informe sua senha.' },
                { min: 8, message: 'A senha deve ter pelo menos 8 caracteres.' }
              ]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />}
                placeholder="Mínimo 8 caracteres"
                autoComplete={modo === 'login' ? 'current-password' : 'new-password'}
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={carregando}
              style={{ fontWeight: 600, marginTop: 4 }}
            >
              {modo === 'login' ? 'Entrar' : 'Criar conta'}
            </Button>
          </Form>

          <div className="login-switch-row">
            <span>{modo === 'login' ? 'Não tem uma conta? ' : 'Já possui uma conta? '}</span>
            <button
              type="button"
              className="login-link-btn"
              onClick={() => {
                setModo(modo === 'login' ? 'signup' : 'login');
                setErro(null);
                setAviso(null);
              }}
            >
              {modo === 'login' ? 'Criar conta' : 'Entrar'}
            </button>
          </div>

          <div className="login-demo-divider">
            <span>ou</span>
          </div>

          <Button
            type="default"
            size="large"
            block
            icon={<ArrowRightOutlined />}
            onClick={onEnterDemo}
          >
            Entrar em modo demonstração
          </Button>
        </div>
      </main>
    </div>
  );
}
