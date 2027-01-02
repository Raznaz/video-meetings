import type { FieldError } from '@heroui/react';
import type { ComponentProps } from 'react';

// свои тексты вместо браузерных: те приходят на языке браузера, а не интерфейса
export const errorText: ComponentProps<typeof FieldError>['children'] = ({
  validationDetails,
  validationErrors,
}) => {
  if (validationDetails.valueMissing) return 'Заполните это поле';
  if (validationDetails.typeMismatch)
    return 'Введите email в формате name@example.com';
  return validationErrors.join(' ');
};
