import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Alert, Button, Typography } from 'antd';
import { toast } from 'sonner';
import { MailOutlined, LockOutlined, CloudOutlined, LogoutOutlined, SyncOutlined } from '@ant-design/icons';
import {
  isSupabaseAuthDisponivel,
  entrarComEmailSenha,
  cadastrarComEmailSenha,
  sairSupabase
} from '../services/supabaseAuth';

export default function ModalAuthSupabase({
  open,
  sessao,
  onClose,
  onAuthSuccess,
  onSyncFromCloud
}) {
  const [form] = Form.useForm();
  const [modo, setModo] = useState('login'); // 'login' | 'signup'
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);
  const authDisponivel = isSupabaseAuthDisponivel();

  useEffect(() => {
    if (open) {
      setErro(null);
      setAviso(null);
      if (!sessao && authDisponivel) {
        form.resetFields();
      }
    }
  }, [open, sessao, authDisponivel, form]);

  const handleSubmit = async () => {
    setErro(null);
    setAviso(null);
    try {
      const { email, password } = await form.validateFields();
      setCarregando(true);
      if (modo === 'login') {
        const novaSessao = await entrarComEmailSenha(email, password);
        toast.success(`Conectado como ${novaSessao.user?.email || email}`);
        await onAuthSuccess?.(novaSessao);
        onClose();
      } else {
        const resultado = await cadastrarComEmailSenha(email, password);
        if (resultado.pendingConfirmation) {
          setAviso('Conta criada! Verifique seu e-mail para confirmar o cadastro antes de entrar.');
          setModo('login');
        } else {
          toast.success(`Conta criada e conectada (${email})!`);
          await onAuthSuccess?.(resultado.sessao);
          onClose();
        }
      }
    } catch (err) {
      if (err?.errorFields) return;
      setErro(err?.message || 'Não foi possível autenticar no Supabase.');
    } finally {
      setCarregando(false);
    }
  };

  const handleLogout = async () => {
    setCarregando(true);
    try {
      await sairSupabase();
      toast.info('Sessão do Supabase encerrada. O modo local continua ativo.');
      onClose();
    } finally {
      setCarregando(false);
    }
  };

  const handleSync = async () => {
    setCarregando(true);
    setErro(null);
    try {
      await onSyncFromCloud?.();
      toast.success('Dados sincronizados com a nuvem.');
    } catch (err) {
      setErro(err?.message || 'Não foi possível sincronizar os dados com a nuvem.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <Modal
      title={
        sessao ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <CloudOutlined style={{ color: 'var(--brand-primary)' }} />
            <span>Conta Conectada</span>
          </span>
        ) : null
      }
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={440}
    >
      {sessao ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 12 }}>
          <Alert
            type="success"
            showIcon
            message="Sessão autenticada · Sincronização protegida"
            description={
              <div style={{ fontSize: 12 }}>
                <div><strong>E-mail:</strong> {sessao.user?.email || 'Usuário autenticado'}</div>
                {sessao.user?.id && (
                  <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
                    ID da conta: <code>{sessao.user.id}</code>
                  </div>
                )}
              </div>
            }
          />
          {erro && <Alert type="error" showIcon message={erro} />}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button
              icon={<SyncOutlined spin={carregando} />}
              loading={carregando}
              disabled={!authDisponivel}
              onClick={handleSync}
            >
              Sincronizar nuvem
            </Button>
            <Button
              danger
              icon={<LogoutOutlined />}
              loading={carregando}
              onClick={handleLogout}
            >
              Sair da conta
            </Button>
          </div>
        </div>
      ) : !authDisponivel ? (
        <Alert
          type="warning"
          showIcon
          message="Supabase não configurado"
          description="Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env para habilitar a sincronização autenticada na nuvem."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 4 }}>
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 48,
                height: 48,
                margin: '0 auto 12px',
                borderRadius: 14,
                background: 'var(--brand-primary-soft)',
                border: '1px solid var(--brand-primary-border)',
                color: 'var(--brand-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 22
              }}
              aria-hidden="true"
            >
              <CloudOutlined />
            </div>
            <Typography.Title level={4} style={{ margin: '0 0 4px' }}>
              {modo === 'login' ? 'Entrar na sua conta' : 'Criar nova conta'}
            </Typography.Title>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {modo === 'login'
                ? 'Sincronize clientes, eventos e histórico na nuvem.'
                : 'Cadastre-se para salvar suas edições na nuvem.'}
            </Typography.Text>
          </div>

          {erro && <Alert type="error" showIcon message={erro} />}
          {aviso && <Alert type="info" showIcon message={aviso} />}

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

          <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
            {modo === 'login' ? 'Não tem uma conta? ' : 'Já possui uma conta? '}
            <button
              type="button"
              onClick={() => {
                setModo(modo === 'login' ? 'signup' : 'login');
                setErro(null);
                setAviso(null);
              }}
              style={{
                background: 'transparent',
                border: 0,
                padding: 0,
                color: 'var(--brand-primary)',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {modo === 'login' ? 'Criar conta' : 'Entrar'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
