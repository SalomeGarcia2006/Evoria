import { AppShell } from '../../../components/layout/AppShell';
import { Card } from '../../../components/ui/Card';
import { PageHero } from '../../../components/ui/PageHero';

const frequentlyAskedQuestions = [
  {
    question: 'No puedo iniciar sesión',
    answer:
      'Comprueba el correo y la contraseña de la empresa correspondiente. Completa la verificación de seguridad si aparece. Si no recuerdas la contraseña, utiliza la recuperación; si la cuenta tiene una restricción temporal, sigue el tiempo indicado en pantalla.',
  },
  {
    question: 'No veo una opción o un módulo',
    answer:
      'Revisa que estés en la cuenta y empresa correctas. La visibilidad de cada acción depende de los permisos y, en algunos casos, del estado del registro. Solicita a la persona administradora que revise tu perfil.',
  },
  {
    question: 'No puedo guardar un formulario',
    answer:
      'Lee el mensaje de validación y revisa los campos marcados, las fechas, las cantidades, el presupuesto y las condiciones del registro. Corrige los datos y vuelve a guardar. Si el error continúa, comparte el mensaje con la persona administradora sin enviar tu contraseña ni códigos.',
  },
  {
    question: 'El enlace de registro o el código no funciona',
    answer:
      'Solicita un enlace vigente si fue renovado o venció. Verifica el dominio del correo y solicita un nuevo código cuando la pantalla lo permita. Revisa también la carpeta de correo no deseado.',
  },
  {
    question: 'No puedo asignar un equipo, recurso o servicio',
    answer:
      'Comprueba que el evento admita la operación, que exista disponibilidad y que tu perfil tenga permiso. En recursos y servicios, revisa también el presupuesto; en equipos, verifica los horarios y el estado del equipo.',
  },
  {
    question: 'El reporte no muestra resultados',
    answer:
      'Comprueba la empresa y los permisos; luego amplía el intervalo, cambia el estado o selecciona Limpiar. Puede que aún no existan registros que coincidan con los filtros.',
  },
];

export default function FrequentlyAskedQuestionsPage() {
  return (
    <AppShell hideTitle title="Preguntas frecuentes">
      <div className="mx-auto grid max-w-6xl gap-5">
        <PageHero
          title="Preguntas frecuentes"
          description="Encuentra orientación para resolver problemas comunes en Evoria."
        />

        <section
          aria-label="Problemas frecuentes"
          className="grid gap-4 md:grid-cols-2"
        >
          {frequentlyAskedQuestions.map((item) => (
            <Card key={item.question} className="p-5 sm:p-6">
              <h2 className="text-lg font-bold text-navy">{item.question}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{item.answer}</p>
            </Card>
          ))}
        </section>
      </div>
    </AppShell>
  );
}
