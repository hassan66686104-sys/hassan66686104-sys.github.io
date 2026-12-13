// Shared Arabic announcements for the existing drag controls.
export function dragA11y(name, destination) {
  return {
    screenReaderInstructions: { draggable: 'اضغط المسافة لبدء السحب. استخدم الأسهم للتحريك. اضغط المسافة للإفلات أو مفتاح الهروب للإلغاء.' },
    announcements: {
      onDragStart: ({ active }) => `بدأ سحب ${name(active.id)}.`,
      onDragOver: ({ active, over }) => over ? `${name(active.id)} فوق ${destination(over.id)}.` : `${name(active.id)} خارج موضع الإفلات.`,
      onDragEnd: ({ active, over }) => over ? `تم إفلات ${name(active.id)} في ${destination(over.id)}.` : 'لم يتغير الموضع.',
      onDragCancel: () => 'أُلغي السحب. لم يتغير الموضع.',
    },
  }
}
