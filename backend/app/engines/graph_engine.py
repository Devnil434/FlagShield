import networkx as nx

from sqlalchemy.orm import Session

from app.db.models import (
    Service,
    ServiceDependency,
    FlagMapping,
)


class GraphEngine:

    def __init__(self, db: Session):
        self.db = db

    def build_graph(self) -> nx.DiGraph:

        graph = nx.DiGraph()

        services = self.db.query(Service).all()

        for service in services:
            graph.add_node(
                service.id,
                name=service.name,
                criticality=service.criticality,
                status=service.status,
            )

        dependencies = self.db.query(
            ServiceDependency
        ).all()

        for dependency in dependencies:

            source = dependency.source_service_id
            target = dependency.target_service_id

            if source in graph and target in graph:
                graph.add_edge(source, target)

        return graph

    def get_graph_data(self):

        graph = self.build_graph()

        nodes = [
            {
                "id": node_id,
                **attributes,
            }
            for node_id, attributes in graph.nodes(data=True)
        ]

        edges = [
            {
                "source": source,
                "target": target,
                "relationship": "depends_on",
            }
            for source, target in graph.edges()
        ]

        return {
            "nodes": nodes,
            "edges": edges,
            "total_services": graph.number_of_nodes(),
            "total_dependencies": graph.number_of_edges(),
            "has_cycles": not nx.is_directed_acyclic_graph(graph),
        }

    def calculate_blast_radius(
        self,
        flag_key: str,
        project_id: str,
    ):

        graph = self.build_graph()

        mappings = self.db.query(FlagMapping).filter(
            FlagMapping.flag_key == flag_key,
            FlagMapping.flagsmith_project_id == project_id,
        ).all()

        direct = {
            mapping.service_id
            for mapping in mappings
            if mapping.service_id in graph
        }

        indirect = set()
        downstream = set()

        for service_id in direct:

            indirect.update(
                nx.ancestors(graph, service_id)
            )

            downstream.update(
                nx.descendants(graph, service_id)
            )

        indirect -= direct

        affected = direct | indirect

        downstream -= affected

        total = graph.number_of_nodes()

        percentage = (
            len(affected) / total * 100
            if total else 0
        )

        def serialize(service_ids):
            return [
                {
                    "id": service_id,
                    **graph.nodes[service_id],
                }
                for service_id in sorted(service_ids)
            ]

        return {
            "flag_key": flag_key,
            "project_id": project_id,
            "mapped": bool(direct),
            "direct_services": serialize(direct),
            "indirect_services": serialize(indirect),
            "downstream_dependencies": serialize(downstream),
            "affected_services": serialize(affected),
            "affected_count": len(affected),
            "total_services": total,
            "blast_radius_percentage": round(percentage, 2),
        }