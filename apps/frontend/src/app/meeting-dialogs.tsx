'use client';

import {
  Alert,
  Button,
  FieldError,
  Form,
  Input,
  Label,
  Modal,
  Spinner,
  TextArea,
  TextField,
} from '@heroui/react';
import { useState, useTransition } from 'react';
import { errorText } from './field-error-text';
import { createMeeting } from './meeting-actions';

type DialogProps = { isOpen: boolean; onClose: () => void };

export function ErrorAlert({ message }: { message: string }) {
  return (
    <Alert status="danger" role="alert">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{message}</Alert.Title>
      </Alert.Content>
    </Alert>
  );
}

export function NewMeetingDialog({ isOpen, onClose }: DialogProps) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container>
        <Modal.Dialog>
          <Modal.CloseTrigger aria-label="Закрыть" />
          <Modal.Header>
            <Modal.Heading>Новая встреча</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            {/* форма монтируется заново при каждом открытии */}
            <NewMeetingForm onClose={onClose} />
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function NewMeetingForm({ onClose }: { onClose: () => void }) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  return (
    <Form
      className="flex flex-col gap-4 p-1"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const description = String(data.get('description')).trim();
        startTransition(async () => {
          const result = await createMeeting({
            title: String(data.get('title')),
            description: description || undefined,
            // здесь, а не на сервере: поле даёт время без часового пояса
            startsAt: new Date(String(data.get('startsAt'))).toISOString(),
          });
          if (result.error) setError(result.error);
          else onClose();
        });
      }}
    >
      {error && <ErrorAlert message={error} />}
      <TextField
        isRequired
        autoFocus
        name="title"
        maxLength={200}
        validate={(value) => (value.trim() ? null : 'Заполните это поле')}
      >
        <Label>Название</Label>
        <Input variant="secondary" placeholder="Планирование спринта" />
        <FieldError>{errorText}</FieldError>
      </TextField>
      <TextField isRequired name="startsAt" type="datetime-local">
        <Label>Дата и время</Label>
        <Input variant="secondary" />
        <FieldError>{errorText}</FieldError>
      </TextField>
      <TextField name="description" maxLength={2000}>
        <Label>Описание (необязательно)</Label>
        <TextArea variant="secondary" rows={3} />
      </TextField>
      <div className="flex justify-end gap-2">
        <Button variant="tertiary" onPress={onClose}>
          Отмена
        </Button>
        <Button type="submit" isPending={isPending}>
          {isPending && <Spinner color="current" size="sm" />}
          Создать
        </Button>
      </div>
    </Form>
  );
}

export function MeetingReadyDialog({ isOpen, onClose }: DialogProps) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container>
        <Modal.Dialog>
          <Modal.Header>
            <Modal.Heading>Встреча создана</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            <p>
              Она уже в расписании. Ссылка и подключение появятся, когда будет
              готова видеосвязь.
            </p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="tertiary" onPress={onClose}>
              Закрыть
            </Button>
            <Button variant="secondary" isDisabled>
              Копировать ссылку
            </Button>
            <Button isDisabled>Подключиться</Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
