export type SpecialistDef = {
  id: string;
  name: string;
  when: string;
  persona: string;
  toolNames: string[];
  handbookTopics: string[];
  match: (text: string) => boolean;
};
