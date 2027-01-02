'use client';

import {
  Alert,
  Button,
  FieldError,
  Form,
  InputGroup,
  Label,
  Spinner,
  TextField,
} from '@heroui/react';
import Link from 'next/link';
import {
  startTransition,
  useActionState,
  useLayoutEffect,
  useState,
} from 'react';
import { login, register, type AuthState } from '../auth-actions';

const MODES = {
  login: {
    action: login,
    title: 'Вход',
    submit: 'Войти',
    autoComplete: 'current-password',
    href: '/register',
    link: 'Нет аккаунта? Зарегистрируйтесь',
  },
  register: {
    action: register,
    title: 'Регистрация',
    submit: 'Создать аккаунт',
    autoComplete: 'new-password',
    href: '/login',
    link: 'Уже есть аккаунт? Войти',
  },
} as const;

// правило API на этапе разработки, см. docs/follow-ups.md
const newPasswordError = (value: string) =>
  /^\d{3}$/.test(value) ? null : 'Пароль должен состоять из 3 цифр';

type Mode = keyof typeof MODES;

export function AuthForm({ mode }: { mode: Mode }) {
  // Next не размонтирует покинутую страницу, а прячет её вместе с состоянием.
  // Новый key при скрытии, чтобы введённый пароль не дождался другого человека.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);

  return <Fields key={visit} mode={mode} />;
}

function Fields({ mode }: { mode: Mode }) {
  const { action, title, submit, autoComplete, href, link } = MODES[mode];
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    action,
    {},
  );
  const [isVisible, setVisible] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {state.error && (
        <Alert status="danger" role="alert">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{state.error}</Alert.Title>
          </Alert.Content>
        </Alert>
      )}
      <Form
        action={formAction}
        // без этого React очищает поля после action, и при ошибке ввод теряется
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => formAction(data));
        }}
        className="flex flex-col gap-4"
      >
        <TextField isRequired name="email" type="email">
          <Label>Email</Label>
          <InputGroup variant="secondary">
            <InputGroup.Input
              autoComplete="email"
              placeholder="name@example.com"
            />
          </InputGroup>
          <FieldError />
        </TextField>
        <TextField
          isRequired
          name="password"
          type={isVisible ? 'text' : 'password'}
          validate={mode === 'register' ? newPasswordError : undefined}
        >
          <Label>Пароль</Label>
          <InputGroup variant="secondary">
            <InputGroup.Input autoComplete={autoComplete} />
            <InputGroup.Suffix className="pr-1">
              <Button
                size="sm"
                variant="ghost"
                onPress={() => setVisible(!isVisible)}
              >
                {isVisible ? 'Скрыть' : 'Показать'}
              </Button>
            </InputGroup.Suffix>
          </InputGroup>
          <FieldError />
        </TextField>
        <Button type="submit" fullWidth isPending={isPending}>
          {isPending && <Spinner color="current" size="sm" />}
          {submit}
        </Button>
      </Form>
      <Link href={href} className="text-center text-sm text-accent">
        {link}
      </Link>
    </div>
  );
}
