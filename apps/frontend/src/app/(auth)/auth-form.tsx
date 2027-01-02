'use client';

import {
  Alert,
  Button,
  Description,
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
  type ComponentProps,
} from 'react';
import { login, register, type AuthState } from '../auth-actions';

const MODES = {
  login: {
    action: login,
    title: 'Вход',
    submit: 'Войти',
    emailAutoComplete: 'username',
    passwordAutoComplete: 'current-password',
    href: '/register',
    link: 'Нет аккаунта? Зарегистрируйтесь',
  },
  register: {
    action: register,
    title: 'Регистрация',
    submit: 'Создать аккаунт',
    emailAutoComplete: 'email',
    passwordAutoComplete: 'new-password',
    href: '/login',
    link: 'Уже есть аккаунт? Войти',
  },
} as const;

// правило API на этапе разработки, см. docs/follow-ups.md
const newPasswordError = (value: string) =>
  /^\d{3}$/.test(value) ? null : 'Пароль должен состоять из 3 цифр';

// свои тексты вместо браузерных: те приходят на языке браузера, а не интерфейса
const errorText: ComponentProps<typeof FieldError>['children'] = ({
  validationDetails,
  validationErrors,
}) => {
  if (validationDetails.valueMissing) return 'Заполните это поле';
  if (validationDetails.typeMismatch)
    return 'Введите email в формате name@example.com';
  return validationErrors.join(' ');
};

type Mode = keyof typeof MODES;

export function AuthForm({ mode }: { mode: Mode }) {
  // Next не размонтирует покинутую страницу, а прячет её вместе с состоянием.
  // Новый key при скрытии, чтобы введённый пароль не дождался другого человека.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);

  return <Fields key={visit} mode={mode} />;
}

function Fields({ mode }: { mode: Mode }) {
  const {
    action,
    title,
    submit,
    emailAutoComplete,
    passwordAutoComplete,
    href,
    link,
  } = MODES[mode];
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
              autoComplete={emailAutoComplete}
              placeholder="name@example.com"
            />
          </InputGroup>
          <FieldError>{errorText}</FieldError>
        </TextField>
        <TextField
          isRequired
          name="password"
          type={isVisible ? 'text' : 'password'}
          validate={mode === 'register' ? newPasswordError : undefined}
        >
          <Label>Пароль</Label>
          <InputGroup variant="secondary">
            <InputGroup.Input autoComplete={passwordAutoComplete} />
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
          {mode === 'register' && (
            <Description>Пароль состоит из 3 цифр</Description>
          )}
          <FieldError>{errorText}</FieldError>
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
