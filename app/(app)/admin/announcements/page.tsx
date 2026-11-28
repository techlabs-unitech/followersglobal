import { supabaseServer } from "@/lib/supabase/server";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { saveAnnouncement, deleteAnnouncement } from "../actions";

type Row = Record<string, any>;
const Fields = ({ a }: { a: Row }) => (
  <>
    {a.id && <input type="hidden" name="id" value={a.id} />}
    <input type="text" name="title" defaultValue={a.title ?? ""} placeholder="Title" aria-label="Title" required />
    <textarea name="body" rows={3} defaultValue={a.body ?? ""} placeholder="Message" aria-label="Message" required />
    <label className="chk"><input type="checkbox" name="published" defaultChecked={a.published ?? true} /> Published</label>
  </>
);

export default async function AdminAnnouncements() {
  const sb = await supabaseServer();
  const { data } = await sb.from("announcements").select("*").order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as Row[];
  return (
    <div className="dash wide">
      <h1 className="pt">Updates</h1>
      <p className="hint">Posts here appear on the customer Updates page.</p>
      <h2 className="h2">New post</h2>
      <ActionForm action={saveAnnouncement} className="svc stack"><Fields a={{}} /><SubmitButton>Post</SubmitButton></ActionForm>
      <h2 className="h2">Existing</h2>
      {rows.map((a) => (
        <div key={a.id}>
          <ActionForm action={saveAnnouncement} className="svc stack"><Fields a={a} /><SubmitButton>Save</SubmitButton></ActionForm>
          <ActionForm action={deleteAnnouncement} className="inl" ><input type="hidden" name="id" value={a.id} /><SubmitButton>Delete</SubmitButton></ActionForm>
        </div>
      ))}
    </div>
  );
}
