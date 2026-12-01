import Notes from "./notes";

interface NotesSectionProps {
  data: { notes?: string };
  onSave: (payload: { lead_notes: string }) => Promise<unknown>;
}

const NotesSection = ({ data, onSave }: NotesSectionProps) => (
  <Notes savedValue={data.notes ?? ""} onSave={(lead_notes) => onSave({ lead_notes })} />
);

export default NotesSection;
